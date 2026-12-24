"""Two small neural agents, exact expectations over a genuinely discrete channel."""
import argparse
import itertools
import json
import os
from pathlib import Path
import time
import numpy as np
import torch
import torch.nn.functional as F

HERE=Path(__file__).resolve().parent
ARMS=('clear','blackout','gaps','fragments','mix','shuffle')
WIDTH=32
STEPS=600
LR=0.025


def world(q):
    return np.indices((q,)*3).reshape(3,-1).T


def channels(q):
    """Matrix from complete calls to observations with explicit erasures."""
    calls=world(q)
    observed=world(q+1)
    clear,gaps,fragments,blackout=np.zeros((4,len(calls),len(observed)))
    indices=np.arange(len(calls))
    def addresses(mask):
        digits=np.where(mask,np.full_like(calls,q),calls)
        return digits@np.array([(q+1)**2,q+1,1])
    clear[indices,addresses(np.zeros(3,bool))]=1
    for i in range(3):
        gaps[indices,addresses(np.arange(3)==i)]+=1/3
        fragments[indices,addresses(np.arange(3)!=i)]+=1/6
    fragments+=.5*clear
    blackout+=(2/3)*clear
    blackout[:,-1]+=1/3
    # Shared intact practice component prevents an unseen mask at test time.
    mix=(gaps+fragments)/2
    out=np.stack((clear,blackout,gaps,fragments,mix))
    return (clear+2*out)/3


def split(q,seed):
    rng=np.random.default_rng(seed+1000000)
    x=world(q)
    return sum(rng.permutation(q)[column] for column in x.T)%q==0


def blocked_split(q,seed):
    # One unseen body partner per coat. The third trait is unconstrained.
    x=world(q)
    match=np.random.default_rng(seed+3000000).permutation(q)
    return match[x[:,0]]==x[:,1]


def projections(q,visible,keep=2):
    """Only the observed training combinations are eligible for a partial prompt."""
    short=[]
    onehot=np.eye(q)
    for places in itertools.combinations(range(3),keep):
        for vals in np.unique(visible[:,places],axis=0):
            demo=np.full((3,q),1/q)
            demo[list(places)]=onehot[vals]
            short.append(demo.ravel())
    return np.array(short)


def params(q,seed):
    rng=np.random.default_rng(seed)
    def network():
        return [rng.normal(size=(3*q,WIDTH))/np.sqrt(3.),np.zeros((1,WIDTH)),
                rng.normal(size=(WIDTH,3*q))/np.sqrt(WIDTH),np.zeros((1,3*q))]
    return network()+network()


def schedule(seed,steps):
    return np.random.default_rng(seed+2000000).permutation(np.repeat([2,3],steps//2))


def mlp(x,w,q,linear=False):
    z=x@w[0]+w[1]
    if not linear:z=torch.tanh(z)
    return (z@w[2]+w[3]).reshape(len(w[0]),-1,3,q)


def distribution(logits):
    # Joint P(message | animal), in base-q order. No sampled or soft message
    # embedding ever reaches the listener.
    a,b,c=logits.softmax(-1).unbind(2)
    return (a[...,None,None]*b[...,None,:,None]*c[...,None,None,:]).flatten(-3)


def train(q,seeds,device,steps=STEPS,lr=LR,full=False,save_examples=False,entropy=0,balance=0,linear="none",practice="none",blocked=False,order="blend",bias=0,grouped=False):
    n=q**3
    b=len(seeds)*len(ARMS)
    x=world(q)
    mask=np.stack([(blocked_split if blocked else split)(q,s) for s in seeds])
    onehot=np.eye(q,dtype=np.float32)
    def tensor(a):
        return torch.as_tensor(a,dtype=torch.float32,device=device)
    # The training graph only takes the visible rows of x as senders' inputs and
    # labels. The receiver is evaluated on every packet, without target metadata.
    visible=x[np.where(np.ones_like(mask) if full else ~mask)[1]].reshape(len(seeds),-1,3)
    train_x=tensor(onehot[visible].reshape(len(seeds),-1,3*q)).repeat_interleave(len(ARMS),0)
    targets=train_x
    if practice!="none":
        keep=1 if practice.startswith('single') else 2
        shorts=np.stack([projections(q,v,keep) for v in visible])
        partial=shorts.shape[1]
        extra=tensor(shorts).repeat_interleave(len(ARMS),0)
        target=extra
        if 'skip' in practice:
            target=extra*(extra==1)*(3/keep)
        size=train_x.shape[1]
        targets=torch.cat([train_x,target],1)
        train_x=torch.cat([train_x,extra],1)
        weight=tensor([.5/size]*size+[.5/partial]*partial)
        if order!="blend":
            triple_w=tensor([1/size]*size+[0]*partial)
            pair_w=tensor([0]*size+[1/partial]*partial)
        if practice.endswith('-only'):
            train_x=extra
            targets=target
            weight=tensor([1/partial]*partial)
    if bias:
        assert practice=='pair-skip-only'
        # Same omitted trait, exactly one changed observed trait.
        def links(prompts):
            known=prompts.reshape(-1,3,q).max(-1)==1
            codes=prompts.reshape(-1,3,q).argmax(-1)
            same_mask=(known[:,None]==known).all(-1)
            one_change=(codes[:,None]!=codes).sum(-1)==1
            return np.transpose(np.where(np.triu(same_mask & one_change,1)))
        edges=np.stack([links(s) for s in shorts]).repeat(len(ARMS),0)
        left,right=torch.as_tensor(edges,device=device).unbind(-1)
        row=torch.arange(b,device=device)[:,None]
        if grouped:
            labels=extra.reshape(b,-1,3,q).argmax(-1)
            changed=(labels[row,left]!=labels[row,right]).float().transpose(1,2)
            if grouped=="scrambled":
                perm=np.array([np.random.default_rng(s+4000000).permutation(changed.shape[2]) for s in seeds])
                perm=torch.as_tensor(perm.repeat(len(ARMS),0),device=device)
                changed=changed.gather(2,perm[:,None].expand(-1,3,-1))
            changed=changed/changed.sum(-1,keepdim=True)
    obs=np.vstack((onehot,np.zeros(q)))[world(q+1)].reshape(-1,3*q)
    packets=tensor(obs)
    radio=tensor(channels(q))
    choices=np.tile(np.arange(len(ARMS)),(steps,len(seeds),1))
    for i,seed in enumerate(seeds):
        choices[:,i,-1]=schedule(seed,steps)
    choices=torch.as_tensor(choices.reshape(steps,b),device=device)
    w=[tensor(np.stack(part)).repeat_interleave(len(ARMS),0).requires_grad_()
       for part in zip(*(params(q,s) for s in seeds))]
    opt=torch.optim.Adam(w,lr=lr,foreach=False)
    trace={}
    # Save parameters during learning. Run all complete-animal probes only
    # after the last optimizer update, including those for the replay.
    if save_examples: trace[0]=[v.detach().clone() for v in w]
    for step in range(steps):
        if order!="blend":
            early=step<steps//2
            use_pairs={"pairs-first":early,"triples-first":not early,"alternate":step%2==0}[order]
            weight=pair_w if use_pairs else triple_w
        opt.zero_grad(set_to_none=True)
        logits=mlp(train_x,w[:4],q,linear in ("sender","both"))
        calls=distribution(logits)
        logp=mlp(packets,w[4:],q,linear in ("receiver","both")).log_softmax(-1).flatten(2)
        # Reordering two finite expectations avoids materializing [B,N,N,3,q].
        value=radio[choices[step]].bmm(logp)
        scores=calls.bmm(value)
        if practice=="none":
            loss=-(scores*train_x).sum()/(3*train_x.shape[1])
        else:
            loss=-((scores*targets).sum(2)*weight).sum()/3
        if entropy:
            # Gradually relax a preference for uncertainty in early messages.
            beta=entropy*max(0.,1-step/(.83*steps))
            neg_h=(calls*calls.clamp_min(1e-30).log()).sum(2)
            loss=loss+beta*(neg_h.sum()/train_x.shape[1] if practice=="none" else (neg_h*weight).sum())/3
        if balance:
            usage=calls.mean(1)
            loss=loss+balance*(usage*usage.clamp_min(1e-30).log()).sum()/3
        if bias:
            p=logits.softmax(-1)
            movement=(p[row,left]-p[row,right]).square().sum(-1)/2
            a1,a2,a3=movement.unbind(-1)
            penalty=(a1*a2+a1*a3+a2*a3) if bias>0 else movement.sum(-1)
            if grouped:
                # Do different traits compete for the same pulse? Penalize that
                # overlap in aggregate, without assigning any position a role.
                effect=changed.bmm(movement)
                per_trait=effect.unbind(1)
                per_slot=effect.unbind(2)
                def overlap(a,b,c):return a*b+b*c+c*a
                penalty=overlap(*per_trait)+overlap(*per_slot)
                if grouped=="row":penalty=overlap(*per_slot)
                if grouped=="column":penalty=overlap(*per_trait)
            loss=loss+abs(bias)*penalty.mean(1).sum()
        loss.backward()
        opt.step()
        if step+1 in (1,5,10,20,40,80,120,200,400,steps):
            with torch.no_grad():
                if not torch.isfinite(loss): raise RuntimeError('nonfinite loss')
                if save_examples or step+1==steps:
                    trace[step+1]=[v.detach().clone() for v in w]
    with torch.no_grad():
        all_x=tensor(onehot[x].reshape(n,-1))
        clean_idx=torch.as_tensor(x@np.array([(q+1)**2,q+1,1]),device=device)
        for k,v in trace.items():
            sender=mlp(all_x,v[:4],q,linear in ("sender","both")).argmax(-1)
            receiver=mlp(packets,v[4:],q,linear in ("receiver","both"))[:,clean_idx].argmax(-1)
            trace[k]=[(d[...,0]*q*q+d[...,1]*q+d[...,2]).cpu().numpy() for d in (sender,receiver)]
    final=np.stack(trace[steps],axis=1).reshape(len(seeds),len(ARMS),2,n)
    records=[]
    for i,seed in enumerate(seeds):
        for j,arm in enumerate(ARMS):
            sent,heard=final[i,j]
            hit=heard[sent]==np.arange(n)
            record=dict(q=q,seed=seed,arm=arm,full=full,entropy=entropy,balance=balance,linear=linear,practice=practice,blocked=blocked,order=order,bias=bias,grouped=grouped,seen=float(hit[~mask[i]].mean()),
                        hidden=float(hit[mask[i]].mean()),all=float(hit.mean()),
                        used=int(len(np.unique(sent))),sent=sent.tolist(),heard=heard.tolist())
            if save_examples and i<12:
                idx=i*len(ARMS)+j
                record['trace']={k:[a[idx].tolist(),r[idx].tolist()] for k,(a,r) in trace.items()}
                record['weights']=[v[idx].detach().cpu().numpy().tolist() for v in w]
            records.append(record)
    return records


def summary(rows):
    for arm in ARMS:
        group=[r for r in rows if r['arm']==arm]
        print(arm,' '.join(f'{k} {np.mean([r[k] for r in group]):.3f}' for k in ('seen','hidden','all','used')),
              'perfect',sum(r['all']==1 for r in group),'/',len(group),flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--device',choices=['cuda','cpu'],default='cpu')
    parser.add_argument('--pilot',action='store_true')
    parser.add_argument('--followup',action='store_true')
    parser.add_argument('--roles',action='store_true')
    parser.add_argument('--out',type=Path,default=HERE/'results')
    args=parser.parse_args()
    os.environ.setdefault('CUBLAS_WORKSPACE_CONFIG',':4096:8')
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    device=args.device
    if device=='cuda':
        free,total=torch.cuda.mem_get_info()
        if free<3*1024**3:raise RuntimeError('Insufficient free GPU memory')
        torch.cuda.set_per_process_memory_fraction(.20)
    started=time.monotonic()
    meta=dict(device=torch.cuda.get_device_name() if device=='cuda' else 'CPU',
              torch=str(torch.__version__),numpy=np.__version__,steps=STEPS,width=WIDTH,lr=LR)
    print(meta,flush=True)
    args.out.mkdir(exist_ok=True,parents=True)
    if args.roles:
        arms=[('base',0,False),('roles',5,True),('local',5,False),('movement',-.05,False),
              ('row',5,'row'),('column',5,'column'),('scrambled',5,'scrambled')]
        for q in (3,4,5,6):
            first,size,stride=(9001,128,64) if q<=4 else (10001,64,16)
            for name,bias,grouped in (arms if q<=4 else arms[:2]):
                records=[]
                for start in range(first,first+size,stride):
                    save=(q==3 and start==first and name in ('base','roles','local'))
                    records.extend(train(q,range(start,start+stride),device,entropy=1,
                                     practice='pair-skip-only',blocked=True,bias=bias,grouped=grouped,
                                     save_examples=save))
                print('role experiment',q,name,flush=True)
                summary(records)
                with (args.out/f'roles{q}-{name}.jsonl').open('w') as f:
                    for r in records:print(json.dumps(r,separators=(',',':')),file=f)
        meta['seconds']=round(time.monotonic()-started,3)
        if device=='cuda':meta['peak_allocated_bytes']=torch.cuda.max_memory_allocated()
        (args.out/'roles.json').write_text(json.dumps(meta,indent=2)+'\n')
        print(meta)
        return
    if args.followup:
        for blocked in (False,True):
            label='blocked' if blocked else 'latin'
            for name,practice in [('triples','none'),('pairs','pair-skip-only'),('mixed','pair-skip'),
                                  ('pairs-first','pair-skip'),('triples-first','pair-skip'),('alternate','pair-skip')]:
                order=name if name in ('pairs-first','triples-first','alternate') else 'blend'
                records=[]
                for start in (8001,8065):
                    records.extend(train(4,range(start,start+64),device,entropy=1,
                                         practice=practice,blocked=blocked,order=order))
                print(label,name,flush=True)
                summary(records)
                with (args.out/f'{label}-{name}.jsonl').open('w') as f:
                    for r in records:print(json.dumps(r,separators=(',',':')),file=f)
        meta['seconds']=round(time.monotonic()-started,3)
        if device=='cuda':meta['peak_allocated_bytes']=torch.cuda.max_memory_allocated()
        (args.out/'followup.json').write_text(json.dumps(meta,indent=2)+'\n')
        print(meta)
        return
    plans=[('baseline',0,'none',False),('full',0,'none',True),
           ('triples',1,'none',False),('pairs',1,'pair-skip-only',False),
           ('uniform',1,'pair-only',False),('plainpairs',0,'pair-skip-only',False),
           ('mixed',1,'pair-skip',False),('singles',1,'single-skip-only',False),
           ('fullexplore',1,'none',True)]
    for q in (3,4):
        for name,e,practice,full in (plans[:2] if args.pilot else plans):
            size=8 if args.pilot else 128
            start=31 if args.pilot else 7001
            records=[]
            for s in range(start,start+size,64):
                save=(q==3 and s==start and not args.pilot and name in ('pairs','triples','uniform'))
                records.extend(train(q,range(s,min(s+64,start+size)),device,full=full,
                                     entropy=e,practice=practice,save_examples=save))
            print(q,name,flush=True)
            summary(records)
            if args.pilot:name='pilot-q'+str(q)+'-'+('full' if full else 'held')
            else:name=f'q{q}-'+name
            with (args.out/(name+'.jsonl')).open('w') as f:
                for r in records: print(json.dumps(r,separators=(',',':')),file=f)
    meta['seconds']=round(time.monotonic()-started,3)
    if device=='cuda':meta['peak_allocated_bytes']=torch.cuda.max_memory_allocated()
    (args.out/('pilot.json' if args.pilot else 'run.json')).write_text(json.dumps(meta,indent=2)+'\n')
    print(meta)

if __name__=='__main__':main()
