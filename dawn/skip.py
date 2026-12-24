import torch
from train import train,summary
torch.set_num_threads(2)
for practice in ('pair-skip-only','single-skip-only'):
    for e in (.5,1,0):
        for q in (3,4):
            print('practice',practice,'entropy',e,'q',q,flush=True)
            summary(train(q,range(31,39),'cpu',entropy=e,practice=practice))
