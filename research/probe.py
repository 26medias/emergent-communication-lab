"""Collect the out-of-sample tie intervention."""
from collections import defaultdict
import csv
import sys

import numpy as np
from evaluate import OUT, diagnostics

groups=defaultdict(dict)
with (OUT/'probe.csv').open('w') as f:
    writer=csv.writer(f)
    writer.writerow(['q','seed','channel','rule','improvements','sideways','ties','edge_score'])
    for row in csv.reader(sys.stdin):
        q,seed,heat,c,steps,rule,up,flat,ties,*code=row
        score=diagnostics(int(q),np.array([code],dtype=int))[0][0]
        writer.writerow([q,seed,c,rule,up,flat,ties,score])
        groups[q,c,rule][seed]=np.array([up,flat,ties,score],dtype=float)

with (OUT/'intervention.csv').open('w') as f:
    writer=csv.writer(f)
    writer.writerow(['q','channel','rule','perfect','up','flat','ties','edges','vs_allow','lo','hi'])
    rng=np.random.default_rng(561)
    for (q,c,rule),g in groups.items():
        data=np.array([g[s] for s in sorted(g)])
        baseline=np.array([groups[q,c,'allow'][s] for s in sorted(g)])
        d=data[:,-1]-baseline[:,-1]
        ci=np.quantile(rng.choice(d,(5000,len(g))).mean(1),[.025,.975])
        writer.writerow([q,c,rule,(data[:,-1]==1).sum(),*data.mean(0),d.mean(),*ci])
