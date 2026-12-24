import torch
from train import train,summary
torch.set_num_threads(3)
for practice in ('single','pair','single-skip','pair-skip'):
    for entropy in (1,0):
        for q in (3,4):
            print('practice',practice,'entropy',entropy,'q',q,flush=True)
            summary(train(q,range(31,39),'cpu',entropy=entropy,practice=practice))
