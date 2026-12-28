"""Malla cerrada en dos piezas: el frente, con el relieve, y la espalda, un volumen liso que solo se adivina al girar."""
import numpy as np,trimesh,cv2,sys,pyfqmr
from foto import FOTO
from scipy.ndimage import gaussian_filter as G,gaussian_filter1d as G1,map_coordinates as mc,distance_transform_edt as edt,binary_erosion
f=np.load('fino.npz');z,M=f['z'],f['M'];H,W=M.shape;b=np.load('base.npz');xl,xr=b['xl'],b['xr']
y0,y1=np.where(M.any(1))[0][[0,-1]];NF,NA,NB=520,360,120
# Más filas donde la silueta corre casi en horizontal, como en los hombros.
yy=np.linspace(y0+1.2,y1-1,4000);gl,gr=[np.gradient(np.interp(yy,np.arange(H),G(v,2.0)),yy) for v in (xl,xr)];ac=np.cumsum(np.sqrt(1+.5*(np.clip(gl,-12,12)**2+np.clip(gr,-12,12)**2)));ys=np.interp(np.linspace(ac[0],ac[-1],NF),ac,yy)
fila=lambda v,s:np.interp(ys,np.arange(H),G(v,s))
# --- frente
L,R=fila(xl,1.6),fila(xr,1.6);m,w=(L+R)/2,(R-L)/2-1.2;tx=-np.cos(np.linspace(0,np.pi,NA));X=m[:,None]+w[:,None]*tx;Y=np.repeat(ys[:,None],NA,1)
Z=mc(z,[Y,X],order=1,mode='nearest')
# --- espalda: arranca en el mismo borde y enseguida se alisa
# Va dos puntos por dentro del frente, para que no asome por el canto.
Me=binary_erosion(M,iterations=2);xl2,xr2=xl.copy(),xr.copy()
for k in range(H):
    c=np.where(Me[k])[0]
    if len(c):xl2[k],xr2[k]=c[0],c[-1]+1
m2,w2=[(fila(xl2,1.6)+s*fila(xr2,1.6))/2 for s in (1,-1)];w2=-w2-1.2
sL,sR=[np.interp(ys,np.arange(H),G(v,7)) for v in (xl2,xr2)];ez0,ez1=Z[:,0],Z[:,-1];sz0,sz1=G1(ez0,16),G1(ez1,16)
prof=G1(np.interp(ys,[95,120,180,240,330,395,440,520,640,800,824,834,1040],[25,80,140,150,120,86,92,112,118,104,70,74,112]),5);p=np.interp(ys,[95,400,440,820,832,1040],[2.1,2.1,2.6,2.6,6,7])
tb=-np.cos(np.linspace(0,np.pi,NB));cerca=np.exp(-(1-np.abs(tb))/.012);ms,ws=(sL+sR)/2,(sR-sL)/2-1.2
Xb=(ms[:,None]+ws[:,None]*tb)*(1-cerca)+(m2[:,None]+w2[:,None]*tb)*cerca;q=(tb+1)/2
bz=(sz0[:,None]*(1-q)+sz1[:,None]*q)*(1-cerca)+(ez0[:,None]*(1-q)+ez1[:,None]*q)*cerca
Zb=bz-prof[:,None]*np.clip(1-np.abs(tb)**p[:,None],0,1)**.5;Yb=np.repeat(ys[:,None],NB,1)
# La espalda se mete un poco por debajo del frente, para que no quede ninguna rendija en la unión.
falda=lambda A,dx,dz,c:np.hstack([(A[:,:1]+(c[:,None]-A[:,:1])*dx if dz is None else A[:,:1]+dz),A,(A[:,-1:]+(c[:,None]-A[:,-1:])*dx if dz is None else A[:,-1:]+dz)])
Xb,Yb,Zb=falda(Xb,.05,None,m),falda(Yb,0,0,m),falda(Zb,0,16,m);NB+=2
# Coronilla y base se cierran en el centro.
def cerrar(X,Y,Z):
    tapa=lambda k,dy:(np.full((1,X.shape[1]),X[k].mean()),np.full((1,X.shape[1]),Y[k,0]+dy),np.full((1,X.shape[1]),Z[k].mean()))
    a,b_=tapa(0,-1.6),tapa(-1,.6);return [np.vstack([p,q,r]) for p,q,r in zip(a,(X,Y,Z),b_)]
X,Y,Z=cerrar(X,Y,Z);Xb,Yb,Zb=cerrar(Xb,Yb,Zb);NF+=2
def rejilla(nf,na,inv):
    i=np.arange(nf-1)[:,None]*na;j=np.arange(na-1)[None];F=np.concatenate([np.stack([i+j,i+na+j,i+j+1],-1).reshape(-1,3),np.stack([i+j+1,i+na+j,i+na+j+1],-1).reshape(-1,3)]);return F[:,::-1] if inv else F
mundo=lambda X,Y,Z:np.c_[(X.ravel()-452)/500,(y1-1-Y.ravel())/500,Z.ravel()/500].astype(np.float32)
def reducir(P,F,n):
    s=pyfqmr.Simplify();s.setMesh(P.astype(np.float64),F.astype(np.int32));s.simplify_mesh(target_count=n,aggressiveness=4,preserve_border=True,verbose=False);v,t,_=s.getMesh();return v.astype(np.float32),t
Pf,Ff=reducir(mundo(X,Y,Z),rejilla(NF,NA,False),int(sys.argv[1]) if len(sys.argv)>1 else 26000)
Pb,Fb=reducir(mundo(Xb,Yb,Zb),rejilla(NF,NB,True),int(sys.argv[2]) if len(sys.argv)>2 else 5000)
# tapa de la coronilla y de la base
# --- dibujos: recorte de la foto con aire, 1024 de alto
bx0,bx1,by0,by1=int(xl[y0:y1].min())-14,int(xr[y0:y1].max())+14,y0-14,y1+14;esc=1024/(by1-by0);tw=int(np.ceil((bx1-bx0)*esc/4)*4)
def a_dibujo(a,inter=cv2.INTER_AREA):
    A=np.float32([[esc,0,-bx0*esc],[0,esc,-by0*esc]]);return cv2.warpAffine(a,A,(tw,1024),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
im=cv2.cvtColor(cv2.imread(FOTO),cv2.COLOR_BGR2RGB).astype(np.float32)/255;k=im.shape[1]/W
A=np.float32([[esc/k,0,-bx0*esc],[0,esc/k,-by0*esc]]);foto=cv2.warpAffine(cv2.GaussianBlur(im,(0,0),.6),A,(tw,1024),flags=cv2.INTER_LINEAR)
lin=np.where(foto<=.04045,foto/12.92,((foto+.055)/1.055)**2.4)
S=a_dibujo(G(np.where(M,f['S'],1.0),2.2).astype(np.float32));S=np.clip(S/np.percentile(S[a_dibujo(M.astype(np.float32))>.5],90),.35,1.3)
alb=lin/(.28+.72*S)[...,None]
dentro=binary_erosion(a_dibujo(M.astype(np.float32))>.5,iterations=4);_,(iy,ix)=edt(~dentro,return_indices=True);alb=alb[iy,ix]           # El fondo de la foto no debe asomar por los bordes.
alb=np.clip(alb/np.percentile(alb[dentro],97)*.90,0,1);srgb=np.where(alb<=.0031308,alb*12.92,1.055*alb**(1/2.4)-.055)
cv2.imwrite('color.png',cv2.cvtColor((srgb*255).round().astype(np.uint8),cv2.COLOR_RGB2BGR))
zz=a_dibujo(z.astype(np.float32))*esc;det=G(lin.mean(2),.8)-G(lin.mean(2),2.6);zz=zz+np.where(dentro,det*8,0)
zz=zz.astype(np.float32);gx=cv2.Sobel(zz,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(zz,cv2.CV_32F,0,1,ksize=3)/8;n=np.dstack([-gx,gy,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True);n=n[iy,ix]
cv2.imwrite('normales.png',cv2.cvtColor(((n*.5+.5)*255).round().astype(np.uint8),cv2.COLOR_RGB2BGR))
aUV=lambda P:np.c_[((P[:,0]*500+452)-bx0)*esc/tw,((y1-1-P[:,1]*500)-by0)*esc/1024].astype(np.float32)
uvf=aUV(Pf);Pt=Pb.copy();yb=y1-1-Pb[:,1]*500;xb=Pb[:,0]*500+452;l,r=np.interp(yb,ys,L),np.interp(yb,ys,R);d=np.minimum(xb-l,r-xb);izq=(xb-l)<(r-xb);d2=34*(1-np.exp(-np.clip(d,0,None)/34))+3;Pt[:,0]=(np.where(izq,l+d2,r-d2)-452)/500;uvb=aUV(Pt)
def normales(P,F):return trimesh.Trimesh(P,F,process=False).vertex_normals.astype(np.float32)
np.savez('malla.npz',Pf=Pf,Ff=Ff,uvf=uvf,Nf=normales(Pf,Ff),Pb=Pb,Fb=Fb,uvb=uvb,Nb=normales(Pb,Fb));print('frente',len(Pf),len(Ff),'espalda',len(Pb),len(Fb),'dibujo',tw,1024,'alto',Pf[:,1].max(),'fondo',Pf[:,2].max(),Pb[:,2].min())
