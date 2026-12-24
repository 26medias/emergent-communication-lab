"""Compare all predictions, weights and traces with a second training run."""
import json
from pathlib import Path
from sys import argv
from itertools import zip_longest

base=Path(__file__).resolve().parent/'results'
repeat=Path(argv[1])
paths=[p for p in base.glob('*.jsonl') if not p.stem.startswith('pilot')]
assert len(paths)==48
count=mismatch=0
for p in sorted(paths):
    errors=0
    with p.open() as a, (repeat/p.name).open() as b:
        for x,y in zip_longest(a,b):
            assert x and y
            old,new=json.loads(x),json.loads(y)
            count+=1
            # Earlier cohorts predate the role and order controls.
            for k,v in dict(blocked=False,order='blend',bias=0,grouped=False).items():
                old.setdefault(k,v)
            errors+=int(old!=new)
    if errors: print(p.name,errors,'mismatches')
    mismatch+=errors
print(count,'complete records checked,',mismatch,'mismatches')
assert count==35328 and mismatch==0
