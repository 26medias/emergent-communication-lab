"""Independent checks of the training objective, learners, and published tables."""
from itertools import permutations,product,combinations
import csv
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'research'))
from evaluate import OUT,diagnostics, evaluate,world


def brute_learner(q, permutation, order, n):
    # Enumerate 1,296 or 82,944 full dictionaries. Score every trait separately.
    x=world(q)
    messages=x[np.argsort(permutation)[order]]
    truth=x[order]
    words=list(permutations(range(q)))
    vocab=np.array(list(product(words,repeat=3)))
    columns=np.arange(3)[:,None]
    best=-1
    total=count=0
    for slots in permutations(range(3)):
        predicted=vocab[:,columns,messages[:,slots].T].transpose(0,2,1)
        match=predicted==truth
        scores=match[:,:n].sum((1,2))
        group=scores.max()
        if group>best:
            total=count=0
            best=group
        if group==best:
            winners=match[scores==best,n:,:].all(2)
            total+=winners.sum()
            count+=winners.size
    votes=[]
    for i in range(n,len(truth)):
        sim=(messages[:n]==messages[i]).sum(1)
        near=truth[:n][sim==sim.max()]
        prob=1
        for j in range(3):
            histogram=np.bincount(near[:,j],minlength=q)
            tied=np.where(histogram==histogram.max())[0]
            prob*=int(truth[i,j] in tied)/len(tied)
        votes.append(prob)
    return total/count,np.mean(votes)


def direct(q,a,k):
    # Explicit conditional sampling for every erasure mask.
    x=world(q)
    traits=exact=count=0
    for mask in combinations(range(3),k):
        for i in range(len(x)):
            eligible=np.all(x[:,mask]==x[i,list(mask)],axis=1)
            sims=(x[a[eligible]]==x[a[i]]).sum(1)
            traits+=sims.mean()
            exact+=(sims==3).mean()
            count+=1
    assert np.isclose(exact/count,q**(k-3))
    return traits/count


rng=np.random.default_rng(43)
for q in (3,4):
    m=q**3
    codes=[np.arange(m),*[rng.permutation(m) for _ in range(6)]]
    orders=np.array([rng.permutation(m) for _ in codes])
    scores=np.array(evaluate(q,np.array(codes),3*q,orders)).T
    for i,a in enumerate(codes):
        e,g,f=diagnostics(q,a[None,:])
        assert np.isclose((2*3+direct(q,a,0))/3,2+1/q)
        assert np.isclose(g[0],direct(q,a,2))
        assert np.isclose(f[0],1.5+direct(q,a,1)/2)
        if i==0:
            assert np.allclose([e[0],g[0],f[0]],[1,2+1/q,2+1/q])
        expected=brute_learner(q,a,orders[i],3*q)
        assert np.allclose(scores[i],expected),(q,i,scores[i],expected)

with (OUT/'scores.csv').open() as f:
    rows=list(csv.DictReader(f))
assert len(rows)==6144
with (OUT/'means.csv').open() as f:
    for row in csv.DictReader(f):
        group=[r for r in rows if int(r['q'])==int(row['q']) and float(r['heat'])==float(row['heat']) and r['channel']==row['channel']]
        assert len(group)==len({r['seed'] for r in group})==256
        assert int(row['perfect'])==sum(float(r['edges'])==1 for r in group)
        for k in list(rows[0])[4:]:
            assert np.isclose(float(row[k]),np.mean([float(r[k]) for r in group]))
with (OUT/'dialects.csv').open() as f:
    count=0
    for q,seed,h,c,t,*code in csv.reader(f):
        assert sorted(map(int,code))==list(range(int(q)**3))
        count+=1
assert count==15360
print('Explicit erasures, exhaustive grammar fit, vote, all 15,360 dictionaries and 24 group means passed.')

# Check the new schedule contrasts, export order and embedded replay frames.
from collections import defaultdict
from evaluate import ORDERS
followup=defaultdict(list)
endpoints={}
with (OUT/'schedules.csv').open() as f:
    for r in csv.DictReader(f):
        q,seed,c=int(r['q']),int(r['seed']),r['channel']
        code=np.fromstring(r['code'],sep=' ',dtype=int)
        assert np.array_equal(np.sort(code),np.arange(q**3))
        edges=diagnostics(q,code[None,:])[0][0]
        assert np.isclose(edges,float(r['edges']))
        assert (edges==1)==bool(float(r['perfect']))
        if seed==3001:
            tmp=np.random.default_rng(300000+seed)
            order=np.array([tmp.permutation(q**3) for _ in range(ORDERS)])
            v=evaluate(q,np.tile(code,(ORDERS,1)),3*q,order)
            assert np.allclose(np.mean(v,axis=1),[float(r['grammar']),float(r['vote'])])
        followup[q,c].append([float(r[k]) for k in ['perfect','edges','grammar','vote']])
        endpoints[q,c,seed]=code
assert len(followup)==12 and len(endpoints)==3072
with (OUT/'schedule_means.csv').open() as f:
    for r in csv.DictReader(f):
        q,c=int(r['q']),r['channel']
        v=np.array(followup[q,c])
        assert v.shape==(256,4)
        assert np.isclose(float(r['perfect_count']),v[:,0].sum())
        assert np.allclose([float(r[k]) for k in ['edges','grammar','vote']],v.mean(0)[1:])
        for ref in ['mix','shuffle']:
            d=v[:,2]-np.array(followup[q,ref])[:,2]
            assert np.isclose(float(r['vs_'+ref]),d.mean())
            assert float(r['lo_'+ref])<=d.mean()<=float(r['hi_'+ref])
frames=defaultdict(list)
with (OUT/'replay.csv').open() as f:
    for q,seed,heat,c,t,*code in csv.reader(f):
        group=frames[int(q),c,int(seed)]
        assert int(t)==len(group)*351
        group.append(np.array(code,dtype=int))
assert len(frames)==48
for (q,c,seed),series in frames.items():
    assert len(series)==25
    assert np.array_equal(series[0],frames[q,'mix',seed][0])
    assert np.array_equal(series[-1],endpoints[q,c,seed])
print('3,072 follow-up dictionaries, summary statistics and all 48 replay endpoints passed.')
