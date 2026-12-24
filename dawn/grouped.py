import torch
from train import train,summary
torch.set_num_threads(3)
for bias in (.2,1,5,20):
    for q in (3,4):
        print('context penalty',bias,'q',q,flush=True)
        summary(train(q,range(31,39),'cpu',entropy=1,practice='pair-skip-only',blocked=True,bias=bias,grouped=True))
