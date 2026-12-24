"""Does a common organization give independently trained pairs a shared language?"""
from collections import Counter
import csv
import itertools

import numpy as np
from analyze import OUT,read,regular
from train import world,ARMS


def crossplay(q,arm):
    group=[r for r in read(f'roles{q}-roles') if r['arm']==arm]
    sent=np.array([r['sent'] for r in group])
    heard=np.array([r['heard'] for r in group])
    x=world(q)
    hits=(heard[:,sent]==np.arange(len(x))).mean(2)
    assert np.allclose(hits.diagonal(),[r['all'] for r in group])
    foreign=hits[~np.eye(len(group),dtype=bool)]
    # Full-cube oracle diagnostic. Infer the role of each position and count
    # distinct vocabularies among perfectly communicating, regular senders.
    counts=Counter()
    dialects=set()
    for i,r in enumerate(group):
        if hits[i,i]!=1 or not regular(x,sent[i],q):continue
        by_slot=x[sent[i]].T
        roles=tuple(next(j for j in range(3) if np.unique(q*col+x[:,j]).size==q) for col in by_slot)
        assert len(set(roles))==3
        counts[roles]+=1
        dialects.add(tuple(sent[i]))
    return [q,arm,len(group),hits.diagonal().mean(),foreign.mean(),1/len(x),
            len(foreign),sum(counts.values()),len(dialects),len(counts),
            *[counts[order] for order in itertools.permutations(range(3))]]


if __name__=='__main__':
    with (OUT/'crossplay.csv').open('w') as f:
        writer=csv.writer(f)
        writer.writerow(['q','arm','n','partner','other','uniform','ordered_swaps',
                         'perfect_regular','distinct_codes','role_orders',
                         '012','021','102','120','201','210'])
        for q in (3,4,5,6):
            for arm in ARMS:
                row=crossplay(q,arm)
                writer.writerow(row)
                if arm=='gaps':print(row)
