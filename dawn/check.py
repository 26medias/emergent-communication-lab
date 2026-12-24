"""Independent audit of visibility, the discrete objective and browser inference."""
import itertools
import json
from pathlib import Path
import sys

import numpy as np
import torch
import torch.nn.functional as F

from train import world,split,blocked_split,projections,distribution,channels,train
from analyze import read,infer


def audit_inputs():
    for q in [3,4,5,6]:
        x=world(q)
        packets=world(q+1)
        ch=channels(q)
        assert np.allclose(ch.sum(2),1)
        counts=(packets!=q).sum(1)
        assert np.allclose(ch[0]@counts,3)
        assert np.allclose(ch[1:]@counts,7/3)
        for i,c in enumerate(x):
            visible=((packets==c)|(packets==q)).all(1)
            assert not ch[:,i,~visible].any()
        for seed in range(9001,9011):
            for blocked in [False,True]:
                test=(blocked_split if blocked else split)(q,seed)
                assert test.sum()==q*q
                v=x[~test]
                prompts=projections(q,v).reshape(-1,3,q)
                assert len(prompts)==3*q*q-(q if blocked else 0)
                assert np.allclose(prompts.sum(-1),1)
                assert np.all((prompts.max(2)==1).sum(1)==2)
                if blocked:
                    absent={tuple(i[:2]) for i in x[test]}
                    assert len(absent)==q
                    for p in prompts:
                        if (p[:2].max(1)==1).all():
                            assert tuple(p[:2].argmax(1)) not in absent


def audit_loss():
    # Enumerate call choices and erasure patterns directly on a tiny batch.
    torch.set_num_threads(2)
    torch.manual_seed(789)
    q=3
    x=world(q)
    p=projections(q,x[~blocked_split(q,9001)])[:2]
    labels=torch.tensor(p==1,dtype=torch.float64).reshape(-1,3,q)
    sender=torch.randn((2,3,q),dtype=torch.float64,requires_grad=True)
    listener=torch.randn(((q+1)**3,3,q),dtype=torch.float64,requires_grad=True)
    logp=F.log_softmax(listener,-1)
    radio=torch.tensor(channels(q)[2])
    calls=distribution(sender[None])[0]
    assert torch.allclose(calls.sum(1),torch.ones(2,dtype=calls.dtype))
    fast=-((calls@(radio@logp.flatten(1)))*labels.flatten(1)).sum()/4
    slow=0
    prob=F.softmax(sender,-1)
    for message in itertools.product(range(q),repeat=3):
        mass=prob[:,0,message[0]]*prob[:,1,message[1]]*prob[:,2,message[2]]
        for erased,w in [(-1,1/3),(0,2/9),(1,2/9),(2,2/9)]:
            address=sum((q if j==erased else value)*(q+1)**(2-j) for j,value in enumerate(message))
            slow-=w*(mass[:,None,None]*logp[address]*labels).sum()/4
    assert torch.allclose(slow,fast,atol=1e-12,rtol=0)
    gf=torch.autograd.grad(fast,(sender,listener),retain_graph=True)
    gs=torch.autograd.grad(slow,(sender,listener))
    assert all(torch.allclose(f,s,atol=1e-12,rtol=0) for f,s in zip(gf,gs))
    # Batched optimization must not allow information transfer between pairs.
    def simulate(seeds):
        return train(3,seeds,'cpu',steps=10,entropy=1,practice='pair-skip-only',
                     blocked=True,save_examples=True,bias=5,grouped=True)
    one=simulate([9001])
    together=simulate([9001,9002])
    assert all(np.allclose(a,b,atol=2e-6) for i,r in enumerate(one)
               for a,b in zip(r['weights'],together[i]['weights']))


def audit_browser(file):
    from collections import Counter
    predictions=json.loads(Path(file).read_text())
    assert len(predictions)==2592
    keys=Counter(tuple(t[:4]) for t in predictions)
    assert len(keys)==2592
    for kind in ('base','roles'):
        runs={r['seed']:r for r in read('roles3-'+kind) if r['arm']=='gaps' and 'weights' in r}
        x=world(3)
        for seed,r in runs.items():
            sender=infer(np.eye(3)[x].reshape(27,9),r['weights'][:4])
            for missing in range(-1,3):
                features=np.eye(3)[x[sender]]
                if missing!=-1:features[:,missing]=0
                out=infer(features.reshape(27,9),r['weights'][4:])
                subset=[a for a in predictions if a[0]==seed and a[1]==kind and a[3]==missing]
                assert len(subset)==27
                assert all(out[a[2]]==a[4] for a in subset)
    print('All 2,592 browser predictions matched the saved models.')


if __name__=='__main__':
    audit_inputs()
    audit_loss()
    print('Inputs, hard channel, direct expected loss, both gradients and batch isolation passed.')
    if len(sys.argv)>1:audit_browser(sys.argv[1])
