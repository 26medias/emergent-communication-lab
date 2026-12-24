import numpy as np
def run(q,s=128,n=10000):
 r=np.random.default_rng(23)
 x=np.indices((q,)*3).reshape(3,-1).T
 m=len(x)
 maps=r.permuted(np.tile(np.arange(m),(s,1)),axis=1)
 sim=np.sum(x[:,None,:]==x,axis=2).astype('int16')
 for mode in (1,2):
  w=((sim==2) if mode==2 else sim).astype('int16')
  d=maps.copy()
  a=np.arange(s)
  for i in range(n):
   u,v=r.integers(m,size=(2,s))
   l,h=d[a,u],d[a,v]
   gain=((w[u]-w[v])*(sim[h[:,None],d]-sim[l[:,None],d])).sum(axis=1) + 2*(3-sim[l,h])*(w[0,0]-w[u,v])
   ok=gain>=0
   d[a[ok],u[ok]]=h[ok]
   d[a[ok],v[ok]]=l[ok]
   if i+1 in [m*10,m*100,n]:
    # every pair with one pulse different should differ in one trait
    good=(sim[d[:,:,None],d[:,None,:]][:,sim==2]==2).mean(axis=1)
    print('q',q,'heard',mode,'step',i+1,'perfect',(good==1).sum(),'edges',good.mean(),good.min(),good.max(),flush=True)
for q in (3,4):run(q)
