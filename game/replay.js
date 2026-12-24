// The browser can enumerate the complete 27-animal grammar family directly.
function grammarScore(t) {
  const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
  const pairs=t.order.map(id=>[callFor(t.code,id),parts(id)])
  let best=-1,count=0,total=0
  for(const slots of perms) for(const a of perms) for(const b of perms) for(const c of perms) {
    const maps=[a,b,c]
    let fit=0,correct=0
    for(let j=0;j<pairs.length;j++) {
      const [call,truth]=pairs[j]
      let matches=0
      for(let i=0;i<3;i++) if(maps[i][call[slots[i]]]===truth[i]) matches++
      if(j<9) fit+=matches
      else if(matches===3) correct++
    }
    if(fit>best){ best=fit;count=0;total=0 }
    if(fit===best){ count++;total+=correct }
  }
  return total/count
}
function replay(){
  const byChannel=ch=>reefData.schedules.find(r=>r.q==='4'&&r.channel===ch)
  const mix=byChannel('mix'),shuffle=byChannel('shuffle')
  const pct=v=>(100*Number(v)).toFixed(1)
  show('A language takes shape',`<p>Both pairs start with the same calls and try identical swaps. One weighs both radios together. The other uses one radio per swap, in shuffled order. Slide through training and watch which pulses come to predict each trait.</p>
    <div class="playback"><label>Run <select id="seed">${Object.keys(reefData.replay).map(k=>`<option ${k==='3002'?'selected':''}>${k}</option>`).join('')}</select></label>
    <label>Swaps tried &nbsp; <output id="step"></output><input type="range" min="0" max="24" value="14" id="scrub"></label></div>
    <div id="comparison"></div>
    <p>Each cell shows how often you could guess one trait from one pulse using the most common answer. A bright 100 means a perfect rule. Try run <b>3004</b> to see the blend win.</p>
    <p><b>On 256 fresh starts with 64 animals</b>, a new grammar learner saw 12 examples. It decoded ${pct(shuffle.grammar)}% of unfamiliar calls after shuffled training and ${pct(mix.grammar)}% after blending. The difference was ${pct(shuffle.vs_mix)} percentage points, with a paired 95% bootstrap interval of ${pct(shuffle.lo_mix)} to ${pct(shuffle.hi_mix)} points.</p>
    <div class="row">${button('lab','Back to results','ghost')}${button('close','Play')}</div>`,'Training replay · 27 animals','lab')
  qs('#seed').onchange=drawReplay
  qs('#scrub').oninput=drawReplay
  drawReplay()
}
function drawReplay(){
  const seed=qs('#seed').value, k=Number(qs('#scrub').value)
  qs('#step').value=(k*351).toLocaleString('en-US')
  qs('#comparison').innerHTML=['mix','shuffle'].map(ch=>{
    const d=reefData.replay[seed][ch][k]
    const cells=['Coat','Body','Pearls'].map((name,i)=>{
      const scores=[0,1,2].map(j=>{
        const counts=Array.from({length:3},()=>[0,0,0])
        d.forEach((id,call)=>counts[parts(call)[j]][parts(id)[i]]++)
        const correct=counts.reduce((n,v)=>n+Math.max(...v),0)
        return `<td style="--power:${correct<16?(correct-9)/22:(correct-5)/22};--ink:${correct<16?'#fff':'#021829'}">${Math.round(correct*100/27)}</td>`
      })
      return `<tr><th scope="row">${name}</th>${scores.join('')}</tr>`
    }).join('')
    return `<div><table><caption>${ch==='mix'?'Even blend':'Shuffled'}</caption><thead><tr><th></th><th>1st</th><th>2nd</th><th>3rd</th></tr></thead><tbody>${cells}</tbody></table>
      <div class="samples">${[0,9,18].map(id=>note(id,d,false)).join('')}</div></div>`
  }).join('')
}
