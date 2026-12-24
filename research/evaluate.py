"""Pass each dialect to listeners who never met the original pair."""
from collections import defaultdict
import csv
from itertools import permutations
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[1] / 'results'
SLOTS = np.array(list(permutations(range(3))))
ORDERS = 16


def world(q):
    return np.indices((q,)*3).reshape(3, -1).T


def evaluate(q, maps, n, order):
    """Vectorized over dictionaries and demonstration orders. Maps: call -> animal."""
    x = world(q)
    # Each demonstration is the same animal across treatments.
    signals = x[np.argsort(maps, axis=1)[np.arange(len(maps))[:, None], order]]
    animals = x[order]
    b = len(order)
    # counts[b, trait, slot, pulse, value]. Fit all 3!*q!^3 grammars exactly
    # by factoring them into the 3! position assignments and 3 symbol mappings.
    counts = np.zeros((b,3,3,q,q), dtype=int)
    np.add.at(counts,(np.arange(b)[:,None,None,None],
                      np.arange(3)[None,:,None,None], np.arange(3)[None,None,:,None],
                      signals[:,:n].transpose(0,2,1)[:,None,:,:],
                      animals[:,:n].transpose(0,2,1)[:,:,None,:]), 1)
    vocab = np.array(list(permutations(range(q))))
    scores = counts[:,:,:,np.arange(q),vocab].sum(-1)
    best = scores.max(-1)
    winners = (scores == best[...,None])
    ways = winners.sum(-1)
    position_scores = best[:,np.arange(3),SLOTS].sum(-1)
    position_weights = ways[:,np.arange(3),SLOTS].prod(-1) * (
        position_scores == position_scores.max(-1, keepdims=True))
    # Marginalize ties uniformly over all optimal *grammars*.
    table = (winners @ np.eye(q, dtype=int)[vocab].reshape(len(vocab),-1))
    table = table.reshape(b,3,3,q,q) / ways[...,None,None]
    given = table[np.arange(b)[:,None,None,None], np.arange(3)[None,:,None,None],
                  np.arange(3)[None,None,:,None],
                  signals[:,n:].transpose(0,2,1)[:,None,:,:],
                  animals[:,n:].transpose(0,2,1)[:,:,None,:]]
    joint = given[:,np.arange(3),SLOTS].prod(2).mean(-1)
    exact = (joint * position_weights).sum(1) / position_weights.sum(1)

    # A different bias: find the nearest examples in call space, vote on
    # each trait separately. Split each tied vote uniformly.
    proximity = (signals[:,n:,None,:] == signals[:,None,:n,:]).sum(-1)
    neighbors = proximity == proximity.max(-1,keepdims=True)
    votes = neighbors.astype(int) @ np.eye(q,dtype=int)[animals[:,:n]].reshape(b,n,-1)
    votes = votes.reshape(b,-1,3,q)
    tied = votes == votes.max(-1,keepdims=True)
    hit = np.take_along_axis(tied,animals[:,n:,:,None],-1)[...,0]
    majority = (hit/tied.sum(-1)).prod(-1).mean(-1)
    return exact, majority


def diagnostics(q, maps):
    x = world(q)
    sim = (x[:,None]==x).sum(-1)
    meaning = sim[maps[:,:,None],maps[:,None,:]]
    neighbors = (meaning[:,sim==2]==2).mean(-1)
    # Expected number of correct traits; includes pairs with the same call.
    gaps = (meaning * ((sim==2) + 3*(sim==3))).sum((1,2))/(3*len(x)*q)
    fragments = 1.5 + (meaning*sim).sum((1,2))/(6*len(x)*q*q)
    return neighbors, gaps, fragments


def evaluate_all():
    groups = defaultdict(list)
    with (OUT/'dialects.csv').open() as f:
        for q, seed, heat, channel, steps, *code in csv.reader(f):
            if heat in ('0','0.6'):
                groups[int(q),heat].append((int(seed),channel,list(map(int,code))))
    with (OUT/'scores.csv').open('w') as f:
        writer = csv.writer(f)
        writer.writerow(['q','heat','seed','channel','edges','gaps_reward','fragments_reward',
                         'grammar_1q','vote_1q','grammar_2q','vote_2q','grammar_3q','vote_3q',
                         'grammar_4q','vote_4q'])
        for (q,heat), group in groups.items():
            print('Evaluating',q,heat,flush=True)
            orders = {}
            for seed,_,_ in group:
                if seed not in orders:
                    rng = np.random.default_rng(300000+seed)
                    orders[seed]=np.array([rng.permutation(q**3) for _ in range(ORDERS)])
            for i in range(0,len(group),24):
                part=group[i:i+24]
                maps = np.array([m for _,_,m in part])
                order = np.vstack([orders[s] for s,_,_ in part])
                assert np.all(np.sort(maps,axis=1)==np.arange(q**3))
                cols = list(diagnostics(q,maps))
                for n in (q,2*q,3*q,4*q):
                    results=evaluate(q,np.repeat(maps,ORDERS,axis=0),n,order)
                    cols.extend(a.reshape(-1,ORDERS).mean(1) for a in results)
                for (seed,channel,_),values in zip(part,zip(*cols)):
                    writer.writerow([q,heat,seed,channel,*values])


def summarize():
    with (OUT/'scores.csv').open() as f:
        table = defaultdict(dict)
        for row in csv.DictReader(f):
            key = (int(row['q']),float(row['heat']),row['channel'])
            table[key][int(row['seed'])] = [float(row[k]) for k in list(row)[4:]]
    values = {k:np.array([group[i] for i in sorted(group)]) for k,group in table.items()}
    rng = np.random.default_rng(560)
    with (OUT/'means.csv').open('w') as f, (OUT/'paired.csv').open('w') as p:
        means = csv.writer(f)
        pairs = csv.writer(p)
        means.writerow(['q','heat','channel','perfect','runs',*list(row)[4:]])
        pairs.writerow(['q','heat','A','B','measure','difference','low','high'])
        for (q,h,c),v in values.items():
            means.writerow([q,h,c,int((v[:,0]==1).sum()),len(v),*v.mean(0)])
            for ref in {'fragments':['gaps','blackout'],'gaps':['blackout'],
                        'fragments-first':['mix','gaps-first','fragments','gaps']}.get(c,[]):
                assert sorted(table[q,h,c])==sorted(table[q,h,ref])
                other = values[q,h,ref]
                indices = rng.integers(len(v),size=(5000,len(v)))
                for k,name in [(0,'perfect'),(7,'grammar_3q'),(8,'vote_3q')]:
                    delta = (v[:,k]==1)*1. - (other[:,k]==1) if not k else v[:,k]-other[:,k]
                    ci = np.quantile(delta[indices].mean(1),[.025,.975])
                    pairs.writerow([q,h,c,ref,name,delta.mean(),*ci])


if __name__ == '__main__':
    evaluate_all()
    summarize()
