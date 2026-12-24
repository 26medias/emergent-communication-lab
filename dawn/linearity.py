import torch
from train import train,summary
torch.set_num_threads(2)
for linear in ('receiver','sender','both'):
    for entropy in (0,1):
        for q in (3,4):
            print('linear',linear,'entropy',entropy,'q',q,flush=True)
            summary(train(q,range(31,39),'cpu',entropy=entropy,linear=linear))
