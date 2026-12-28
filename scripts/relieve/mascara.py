"""Recorta la escultura del fondo de la foto. El contorno aproximado está puesto a mano."""
import cv2,numpy as np
from foto import FOTO
im=cv2.imread(FOTO);H,W=im.shape[:2];k=W/900
m=np.full((H,W),cv2.GC_PR_BGD,np.uint8)
P=lambda pts:(np.array(pts)*k).astype(np.int32)
# contorno generoso (posible) e interior seguro, a mano sobre la foto
fuera=P([(330,95),(420,88),(560,95),(585,230),(560,370),(660,430),(760,500),(815,560),(838,650),(760,720),(620,790),(545,825),(550,900),(575,960),(585,1050),(290,1050),(292,960),(340,900),(335,815),(190,755),(70,660),(90,570),(150,500),(330,420),(345,370),(315,230)])
dentro=P([(370,150),(450,115),(530,150),(535,300),(520,390),(640,460),(740,540),(790,620),(700,700),(600,760),(515,800),(510,830),(505,960),(545,985),(545,1030),(325,1030),(325,985),(385,960),(390,830),(330,785),(210,730),(105,640),(170,540),(350,430),(375,390),(360,300)])
z=np.zeros((H,W),np.uint8);cv2.fillPoly(z,[fuera],1);m[z==0]=cv2.GC_BGD;m[z==1]=cv2.GC_PR_FGD
z[:]=0;cv2.fillPoly(z,[dentro],1);m[z==1]=cv2.GC_FGD
a,b=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(im,m,None,a,b,8,cv2.GC_INIT_WITH_MASK)
M=((m==1)|(m==3)).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(M);M=(l==1+np.argmax(s[1:,4])).astype(np.uint8)
M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((9,9)));M=(cv2.GaussianBlur(M.astype(np.float32),(0,0),2.2)>.5).astype(np.uint8)
np.save('mascara.npy',M);o=im.copy();o[M==0]=(200,60,200);cv2.imwrite('mascara.png',cv2.resize(o,(900,1105)));print(M.sum()/M.size)
