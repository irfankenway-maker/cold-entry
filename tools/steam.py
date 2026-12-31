# Used by scripts/steam.mjs: python3 tools/steam.py OUT SCENE pass=weight[:r,g,b] ... [bloom= exp= gog= gl= con= blk= sub= gt=] adds the lamps of one picture together in linear light and lets the goggles and lasers glow. sub: how much of what shines by itself (sparks, lasers) every lamp leaves out, or it would count once for each.
import sys,numpy as np
from PIL import Image,ImageFilter
def lin(p): return (np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255)**2.2
def blur(c,r):
    H,W=c.shape;f=max(1,int(r/3));w,h=max(8,W//f),max(8,H//f);x=np.asarray(Image.fromarray(c).resize((w,h),Image.BOX));q=r/f;n=int(q*3)+1;k=np.exp(-.5*(np.arange(-n,n+1)/q)**2);k/=k.sum()
    for ax in(0,1): x=np.apply_along_axis(lambda v:np.convolve(np.pad(v,n,'edge'),k,'valid'),ax,x)
    return np.asarray(Image.fromarray(x.astype(np.float32)).resize((W,H),Image.BICUBIC))
lim={'back':1.2,'fire':1.}
def mix(base,passes,bloom=.35,exp=1.,sat=1.,con=1.,gog=0.,gl=.5,blk=.06,sub=0.,gt=.004):
    a=None;gm=0;own=lin(f'{base}-none.png')*sub if sub else 0
    for n,w,t in passes:
        x=lin(f'{base}-{n}.png')
        if n!='none' and sub:x=np.clip(x-own,0,1)
        if gog and n in('key','left'):gm=np.maximum(gm,np.clip(x[...,1]-1.7*np.maximum(x[...,0],x[...,2])-gt,0,1))
        if n!='none':q=lim.get(n,.3);x=q*(1-np.exp(-x/q))
        if t: x=x.mean(2,keepdims=True)*(1-.35)*np.array(t,np.float32)+x*.35*np.array(t,np.float32)
        a=x*w if a is None else a+x*w
    H=a.shape[0]
    if gog:
        e=np.clip(gm*gog,0,1.7);e=e+gl*(blur(e.astype(np.float32),H/220)*1.2+blur(e.astype(np.float32),H/60)*1.5+blur(e.astype(np.float32),H/20)*1.5);a=a+e[...,None]*np.array([.1,1,.3],np.float32)
    hi=np.clip(a-.45,0,4)
    g=np.zeros_like(a)
    for r,k in((H/300,.5),(H/60,.3),(H/18,.2)):
        g+=k*np.stack([blur(hi[...,i],r) for i in range(3)],2)
    a=(a+g*bloom*3)*exp
    a=1-np.exp(-a*1.6)
    a=np.clip(a,0,1)**(1/2.2)
    a=np.clip((a-blk)/(1-blk),0,1)
    if con!=1: a=a+(a*a*(3-2*a)-a)*(con-1)
    m=a.mean(2,keepdims=True);a=m+(a-m)*sat
    return np.clip(a,0,1)
if __name__=='__main__':
    o,base,*L=sys.argv[1:];P=[];K={}
    for q in L:
        n,v=q.split('=')
        if n in('bloom','exp','sat','con','gog','gl','blk','sub','gt'):K[n]=float(v);continue
        w,_,t=v.partition(':');P.append((n,float(w),[float(x) for x in t.split(',')] if t else None))
    Image.fromarray((mix(base,P,**K)*255).astype(np.uint8)).save(o)
