"""Audit the hard-symbol predictions and summarize matched starts."""
from collections import defaultdict
import csv
import json

import numpy as np
from train import HERE,ARMS,world,blocked_split,split

OUT=HERE/'results'


def read(name):
    with (OUT/(name+'.jsonl')).open() as f:
        for line in f:
            yield json.loads(line)


def infer(features,weights):
    a,b,c,d=map(np.asarray,weights)
    out=np.tanh(features@a+b)@c+d
    return out.reshape(-1,3,3).argmax(2)@np.array([9,3,1])


def regular(x,calls,q):
    if len(np.unique(calls))!=len(x): return False
    y=x[calls]
    for col in range(3):
        good=False
        for trait in range(3):
            encoded=x[:,trait]*q+y[:,col]
            if np.count_nonzero(np.bincount(encoded))==q:
                good=True
                break
        if not good:return False
    return True


def audit(name,r):
    q=r['q']
    x=world(q)
    hidden=(blocked_split if r.get('blocked') or name.startswith('blocked') else split)(q,r['seed'])
    sent=np.array(r['sent'])
    heard=np.array(r['heard'])
    assert len(sent)==len(heard)==len(x)
    assert 0<=min(sent.min(),heard.min()) and max(sent.max(),heard.max())<len(x)
    guesses=heard[sent]
    hit=guesses==np.arange(len(x))
    assert np.allclose([r['seen'],r['hidden'],r['all']],
                       [hit[~hidden].mean(),hit[hidden].mean(),hit.mean()])
    if 'weights' in r:
        features=np.eye(3)[x].reshape(27,-1)
        assert np.array_equal(sent,infer(features,r['weights'][:4]))
        assert np.array_equal(heard,infer(features,r['weights'][4:]))
        assert r['trace']['600']==[sent.tolist(),heard.tolist()]
    # Fraction of exactly held-out answers that the receiver emits for *any* call.
    reachable=np.isin(np.where(hidden)[0],np.unique(heard)).mean()
    return [*map(float,(r['seen'],r['hidden'],r['all'],r['used'],reachable)),
            float(hit.all()),float(regular(x,sent,q))]


def main():
    grouped=defaultdict(dict)
    for path in sorted(OUT.glob('*.jsonl')):
        if path.name.startswith('pilot'):continue
        for r in read(path.stem):
            seed=r['seed']
            g=grouped[path.stem,r['arm']]
            assert seed not in g
            g[seed]=audit(path.stem,r)
    assert len(grouped)==288,len(grouped)
    table={}
    with (OUT/'means.csv').open('w') as f:
        writer=csv.writer(f)
        writer.writerow(['group','arm','runs','reference_train','reference_test','all',
                         'vocabulary','reachable_test','perfect_runs','regular_senders'])
        for (name,arm),rows in grouped.items():
            values=np.array([rows[k] for k in sorted(rows)])
            assert len(values)==(64 if name.startswith(('roles5','roles6')) else 128)
            writer.writerow([name,arm,len(values),*values.mean(0)[:5],*values.sum(0)[5:].astype(int)])
            table[name,arm]=values
    comparisons=[]
    for q in (3,4):
        for x,y in [('pairs','triples'),('pairs','uniform'),('mixed','triples'),('pairs','plainpairs')]:
            comparisons.append((f'q{q}-{x}',f'q{q}-{y}'))
        for x in ['local','row','column','movement','scrambled']:
            comparisons.append((f'roles{q}-roles',f'roles{q}-{x}'))
    for name in ('latin','blocked'):
        for x in ['pairs','mixed','pairs-first','triples-first','alternate']:
            comparisons.append((f'{name}-{x}',name+'-triples'))
    for q in (3,4,5,6):comparisons.append((f'roles{q}-roles',f'roles{q}-base'))
    rng=np.random.default_rng(11842)
    with (OUT/'contrasts.csv').open('w') as f:
        writer=csv.writer(f)
        writer.writerow(['condition','reference','radio','metric','mean_difference','low','high'])
        for a,b in comparisons:
            for arm in ARMS:
                assert grouped[a,arm].keys()==grouped[b,arm].keys()
                delta=table[a,arm]-table[b,arm]
                sample=rng.integers(len(delta),size=(5000,len(delta)))
                for j,label in enumerate(['reference_train','reference_test','all']):
                    ci=np.quantile(delta[:,j][sample].mean(1),[.025,.975])
                    writer.writerow([a,b,arm,label,delta[:,j].mean(),*ci])
    print(sum(map(len,table.values())),'trained pairs verified')
    for (name,arm),v in table.items():
        if arm=='gaps':
            print(name,'known, test, all, vocab, reachable',np.round(v.mean(0)[:5],4),
                  'perfect, regular',v.sum(0)[5:].astype(int))

if __name__=='__main__':main()
