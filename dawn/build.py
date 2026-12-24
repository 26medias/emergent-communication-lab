"""Build the portable, offline comparison from trained weights and measured tables."""
import csv
import json
from pathlib import Path

HERE=Path(__file__).resolve().parent
GAME=HERE.parent/'game'
OUT=HERE/'results'


def build():
    models={}
    for mode in ['roles','base']:
        with (OUT/f'roles3-{mode}.jsonl').open() as f:
            for line in f:
                row=json.loads(line)
                if row['arm']!='gaps' or 'weights' not in row:continue
                pair=models.setdefault(row['seed'],{})
                pair[mode]=row['weights']
    import numpy as np
    for seed,m in models.items():
        m['missing']=np.random.default_rng(seed+3000000).permutation(3).tolist()
    with (OUT/'means.csv').open() as f:
        data={r['group']:r for r in csv.DictReader(f) if r['arm']=='gaps'}
    template=(GAME/'template.html').read_text()
    head=template.split('<div id="progress"')[0].replace(
        'Signal Reef · A game about an invented language','Signal Reef · First Light')
    head=head.replace('/*STYLE*/',(GAME/'style.css').read_text()+(HERE/'dawn.css').read_text())
    helpers=(GAME/'ui.js').read_text().split('function note(')[0]
    code=(GAME/'reef.js').read_text()+(GAME/'life.js').read_text()+helpers
    payload=json.dumps(dict(models=models,results=data),separators=(',',':'))
    output=(head+(HERE/'body.html').read_text()+
            "<script>\n'use strict';\nconst study="+payload+';'+code+
            (HERE/'dawn.js').read_text()+'</script></body></html>')
    (HERE.parent/'First Light.html').write_text(output)
    print(len(models),'paired runs in',len(output.encode()),'bytes')


if __name__=='__main__':build()
