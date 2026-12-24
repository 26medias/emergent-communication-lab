import torch
from train import train,summary
torch.set_num_threads(2)
for e,b in [(0.5,0),(1,0),(1.5,0),(0,0.5),(0,1),(1,.5)]:
    for q in (3,4):
        rows=train(q,range(31,39),'cpu',entropy=e,balance=b)
        print('q',q,'entropy',e,'balance',b)
        summary(rows)
