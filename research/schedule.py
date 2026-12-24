"""Matched count control: shuffled, interleaved and blocked channel switches."""
from collections import defaultdict
import csv
import sys
import numpy as np
from evaluate import OUT, ORDERS, evaluate, diagnostics

groups=defaultdict(list)
with (OUT/'schedules.csv').open('w') as f:
    writer=csv.writer(f)
    writer.writerow(['q','seed','channel','perfect','edges','grammar','vote','code'])
    for q,seed,h,c,steps,*code in csv.reader(sys.stdin):
        groups[int(q),c].append((int(seed),list(map(int,code))))
    values={}
    for (q,c),runs in groups.items():
        seeds=np.array([seed for seed,_ in runs])
        assert np.array_equal(seeds,np.arange(3001,3257))
        codes=np.array([m for _,m in runs])
        scores=[]
        for i in range(0,256,16):
            orders=[]
            for s in seeds[i:i+16]:
                rng=np.random.default_rng(300000+s)
                orders.extend(rng.permutation(q**3) for _ in range(ORDERS))
            batch=codes[i:i+16]
            edges=diagnostics(q,batch)[0]
            grammar,votes=evaluate(q,np.repeat(batch,ORDERS,axis=0),3*q,np.array(orders))
            scores.extend(zip((edges==1)*1.,edges,grammar.reshape(-1,ORDERS).mean(1),
                              votes.reshape(-1,ORDERS).mean(1)))
        values[q,c]=np.array(scores)
        for seed,summary,code in zip(seeds,scores,codes):
            writer.writerow([q,seed,c,*summary,' '.join(map(str,code))])
rng=np.random.default_rng(562)
with (OUT/'schedule_means.csv').open('w') as f:
    writer=csv.writer(f)
    writer.writerow(['q','channel','perfect_count','edges','grammar','vote',
                     'vs_mix','lo_mix','hi_mix','vs_shuffle','lo_shuffle','hi_shuffle'])
    for (q,c),v in values.items():
        contrasts=[]
        for ref in ['mix','shuffle']:
            delta=(v-values[q,ref])[:,2]
            ci=np.quantile(rng.choice(delta,(5000,len(delta))).mean(1),[.025,.975])
            contrasts.extend([delta.mean(),*ci])
        writer.writerow([q,c,int(v[:,0].sum()),*v.mean(0)[1:],*contrasts])
