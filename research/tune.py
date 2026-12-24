"""Read an evolve CSV (multiple sizes possible) from stdin."""
from collections import defaultdict
import sys
import numpy as np

scores = defaultdict(list)
for line in sys.stdin:
    q, seed, heat, channel, t, *code = line.strip().split(',')
    q = int(q)
    x = np.indices((q,)*3).reshape(3, -1).T
    edges = (x[:,None] == x).sum(2) == 2
    a = np.array(code, dtype=int)
    scores[q,heat,channel].append(edges[a[:,None],a][edges].mean())

print("q heat channel perfect/all edges")
for (q,h,c), group in scores.items():
    print(q,h,c,f'{group.count(1)}/{len(group)}',round(np.mean(group),3))
