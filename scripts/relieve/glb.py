"""Junta malla y dibujos en un .glb con las posiciones guardadas en enteros de 16 bits."""
import numpy as np,json,struct,io,sys
from PIL import Image
m=np.load('malla.npz');bins=[];views=[];acc=[]
def mete(b,target=None):
    o=sum(len(x) for x in bins);b+=b'\0'*(-len(b)%4);bins.append(b);views.append({'buffer':0,'byteOffset':o,'byteLength':len(b),**({'target':target} if target else {})});return len(views)-1
P=np.vstack([m['Pf'],m['Pb']]);lo,hi=P.min(0),P.max(0);esc=float((hi-lo).max())
def pos(p):q=np.round((p-lo)/esc*65535).astype('<u2');q4=np.zeros((len(q),4),'<u2');q4[:,:3]=q;v=mete(q4.tobytes(),34962);views[v]['byteStride']=8;acc.append({'bufferView':v,'componentType':5123,'normalized':True,'count':len(q),'type':'VEC3','min':(q.min(0)/1).tolist(),'max':(q.max(0)/1).tolist()});return len(acc)-1
def nor(n):q=np.zeros((len(n),4),'i1');q[:,:3]=np.round(n*127);v=mete(q.tobytes(),34962);views[v]['byteStride']=4;acc.append({'bufferView':v,'componentType':5120,'normalized':True,'count':len(n),'type':'VEC3'});return len(acc)-1
def tex(u):q=np.round(np.clip(u,0,1)*65535).astype('<u2');acc.append({'bufferView':mete(q.tobytes(),34962),'componentType':5123,'normalized':True,'count':len(u),'type':'VEC2'});return len(acc)-1
def ind(f):q=f.ravel().astype('<u2' if f.max()<65535 else '<u4');acc.append({'bufferView':mete(q.tobytes(),34963),'componentType':5123 if q.dtype==np.dtype('<u2') else 5125,'count':q.size,'type':'SCALAR'});return len(acc)-1
prims=[{'attributes':{'POSITION':pos(m['P'+c]),'NORMAL':nor(m['N'+c]),'TEXCOORD_0':tex(m['uv'+c])},'indices':ind(m['F'+c]),'material':0} for c in 'fb']
def img(f,q):b=io.BytesIO();Image.open(f).convert('RGB').save(b,'WEBP',quality=q,method=6);return mete(b.getvalue())
im=[{'bufferView':img('color.png',86),'mimeType':'image/webp'},{'bufferView':img('normales.png',88),'mimeType':'image/webp'}]
g={'asset':{'version':'2.0','generator':'arteria'},'extensionsUsed':['KHR_mesh_quantization','EXT_texture_webp'],'extensionsRequired':['KHR_mesh_quantization','EXT_texture_webp'],'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'children':[1,2],'scale':[esc]*3,'translation':lo.tolist()},{'name':'frente','mesh':0},{'name':'espalda','mesh':1}],'meshes':[{'primitives':[p]} for p in prims],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.5},'emissiveTexture':{'index':1}}],'textures':[{'extensions':{'EXT_texture_webp':{'source':0}}},{'extensions':{'EXT_texture_webp':{'source':1}}}],'images':im,'accessors':acc,'bufferViews':views}
B=b''.join(bins);g['buffers']=[{'byteLength':len(B)}];J=json.dumps(g,separators=(',',':')).encode();J+=b' '*(-len(J)%4);o=sys.argv[1]
open(o,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(B))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(B),b'BIN\0')+B);print(o,round((28+len(J)+len(B))/1024),'KB')
