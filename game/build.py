"""Pack all code, vector artwork and measured data into a single offline game."""
import csv
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
GAME=ROOT/'game'


def rows(name):
    with (ROOT/'results'/name).open() as f:
        return list(csv.DictReader(f))


def build():
    with (ROOT/'results/dialects.csv').open() as f:
        lookup={(int(q),int(seed),h,ch):list(map(int,code))
                for q,seed,h,ch,t,*code in csv.reader(f)}
    seeds = [int(r['seed']) for r in rows('scores.csv')
             if r['q']=='3' and r['channel']=='fragments-first'
             and r['edges']=='1.0' and r['heat']=='0']
    play=[dict(seed=s,code=lookup[3,s,'0','fragments-first']) for s in seeds]
    means=[{k:(v if k=='channel' else round(float(v),6)) for k,v in row.items()}
           for row in rows('means.csv')]
    blind=[dict(seed=s,ch=c,code=lookup[3,s,'0',c])
           for s in range(1001,1257) for c in ('blackout','mix','fragments-first')]
    replay={}
    with (ROOT/'results/replay.csv').open() as f:
        for q,seed,h,ch,t,*code in csv.reader(f):
            if ch in ('mix','shuffle'):
                replay.setdefault(seed,{}).setdefault(ch,[]).append(list(map(int,code)))
    schedules=rows('schedule_means.csv')
    data=dict(play=play,means=means,blind=blind,replay=replay,schedules=schedules)
    source=(GAME/'template.html').read_text()
    js='\n'.join((GAME/(key+'.js')).read_text() for key in ('reef','life','model','ui','lab','replay'))
    output=(source.replace('/*STYLE*/',(GAME/'style.css').read_text())
            .replace('/*DATA*/','const reefData='+json.dumps(data,separators=(',',':'))+';')
            .replace('/*SCRIPT*/',js))
    (ROOT/'Signal Reef.html').write_text(output)
    print('Packed',len(play),'regular and',len(blind),'blind-test dialects.')


if __name__=='__main__':
    build()
