const channelNames={
  'blackout':'Blackout','gaps':'Gaps','fragments':'Fragments','mix':'Even blend',
  'gaps-first':'Gaps → fragments','fragments-first':'Fragments → gaps'
}
let trial=null
const settings={q:4,heat:0,learner:'grammar',count:3}
function field(key,name,choices){
  return `<label>${name}<select data-setting="${key}">${choices.map(([v,title])=>`<option value="${v}" ${settings[key]===v?'selected':''}>${title}</option>`).join('')}</select></label>`
}
function lab(){
  show('Could a stranger learn it?',`
    <p>Two agents start with a private dictionary. One sends a three-pulse call. The other picks a creature that fits what arrived. The pair swaps meanings to improve how many traits the listener gets right. Every radio delivers <b>two pulses on average</b>.</p>
    <div class="filters">
      ${field('q','Reef',[[3,'27 animals'],[4,'64 animals']])}
      ${field('heat','Search',[[0,'Greedy'],[.6,'Cooling']])}
      ${field('learner','New listener',[['grammar','Grammar'],['vote','Neighbor vote']])}
      ${field('count','Examples',[1,2,3,4].map(n=>[n,n*settings.q]))}
    </div>
    <div id="chart" aria-live="polite"></div>
    <div class="row">${button('blindIntro',trial&&!trial.finished?'Resume blind test':trial?'View your result':'Take the blind test')}${button('replay','Replay training','ghost')}${button('close','Back to the reef','ghost')}</div>
    <details><summary>What do the radios do?</summary>
    <p><b>Blackout</b> loses every third call on average. <b>Gaps</b> drops one random pulse from each call. <b>Fragments</b> passes half the calls intact and keeps a single random pulse from the rest.</p>
    <p><b>Even blend</b> averages the gaps and fragments rewards for each change. The arrows show the same two channels used in sequence, switching halfway through training.</p></details>
    <details><summary>How to read the experiment</summary>
    <p>All 256 starts per condition already communicate perfectly with a clear signal. Partners share a lookup table. Greedy pairs keep improvements and ties. Cooling pairs sometimes accept a worse score early on. The cooling rate was selected after a pilot that favored fragments.</p>
    <p>We then replace the listener. <b>Grammar</b> fits a rule for each position. <b>Neighbor vote</b> predicts each trait from the examples with the most pulses in common. Each learner gets 16 different sets of examples per dictionary, then faces all remaining creatures with a clear signal.</p>
    <p>Your guided dive uses a fully regular dialect from the fragments-first group, seed ${reefData.play[state.reef].seed}. It’s handpicked for play. The chart includes every run in each condition. No human scores enter these averages.</p></details>`,'Research log · simulated listeners','lab')
  chart()
}
function chart(){
  const {q,heat,learner,count}=settings
  const rows=reefData.means.filter(r=>r.q===q && r.heat===heat)
  const score=r=>r[learner+'_'+count+'q']
  const diff=100*(score(rows.find(r=>r.channel==='fragments-first'))-score(rows.find(r=>r.channel==='mix')))
  qs('#chart').innerHTML=`<div class="caption">Exact matches on ${q**3-q*count} unfamiliar calls</div>`+
    rows.map(r=>`<div class="barrow"><span>${channelNames[r.channel]}</span><div class="bar"><i style="width:${100*score(r)}%"></i></div><strong>${(score(r)*100).toFixed(1)}%</strong></div>`).join('')+
    `<p>Using fragments first and gaps second scored <b>${Math.abs(diff).toFixed(1)} percentage points ${diff>=0?'above':'below'} the even blend</b> here. Each bar averages 256 dictionaries. Guessing uniformly among all ${q**3} animals gives ${(100/q**3).toFixed(1)}%.</p>`
}
modal.addEventListener('change',e=>{
  if(e.target.dataset.setting){
    const k=e.target.dataset.setting
    settings[k]=k==='learner'?e.target.value:Number(e.target.value)
    if(k==='q') [...modal.querySelector('select[data-setting=count]').options].forEach((o,i)=>o.textContent=(i+1)*settings.q)
    chart()
  }
  if(e.target.dataset.trait!==undefined){
    trial.selection[Number(e.target.dataset.trait)]=Number(e.target.value)
    updatePreview()
  }
})
function blindIntro(){
  if(trial) return trialView()
  show('Take the listener’s seat',`<p>You’ll get <b>9 examples</b> and <b>18 new calls</b> in a randomly chosen dialect. It might be regular, partly regular or completely scrambled. The test hides the radio condition and your score until the end.</p>
    <p>For each call, choose the coat, body and pearl count. You can consult the nine examples throughout. There’s no timer. Closing this panel pauses your test until you return. Reloading the page clears it.</p>
    <p>Nothing is sent anywhere. You can download your answers at the end.</p>
    <div class="row">${button('startTrial','Begin blind test')}${button('lab','Research','ghost')}</div>`,'Blind test · 27 animals')
}
function randomOrder(n){
  const order=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  return order
}
function startTrial(){
  const dialect=reefData.blind[Math.floor(Math.random()*reefData.blind.length)]
  // Re-label glyphs in each position so a familiar guided dialect has a fresh vocabulary.
  const symbols=[0,1,2].map(()=>randomOrder(3))
  const code=dialect.code.map((_,i)=>dialect.code[parts(i).reduce((n,v,j)=>3*n+symbols[j][v],0)])
  trial={seed:dialect.seed,condition:dialect.ch,code,order:randomOrder(27),
    selection:[-1,-1,-1],answers:[],finished:false,version:1}
  trialView()
}
function trialView(){
  const t=trial
  if(t.finished) {
    const total=t.answers.filter((a,i)=>a===t.order[i+9]).length
    show(`${total} of 18 calls matched`,`<p>Your radio was <b>${channelNames[t.condition]}</b> from simulation ${t.seed}. You matched ${(total*100/18).toFixed(1)}% of the new calls on this one dictionary. Given the same nine examples, the grammar learner would average <b>${grammarScore(t).toFixed(1)} matches</b> across equally good rules. A single try can’t tell us which condition is easiest for people.</p>
      <div class="row">${button('export','Save answers')}${button('startTrial','Another test','ghost')}${button('lab','Research','ghost')}</div>
      <details><summary>Review your calls</summary>${t.answers.map((v,i)=>`<p><b>${i+1}. ${v===t.order[i+9]?'Match':'Miss'}</b> · You chose ${animalName(v)}.</p>${note(t.order[i+9],t.code,false)}`).join('')}</details>`,'Blind test · your result','lab')
    return
  }
  const index=t.answers.length
  const fields=[['Coat','Mint dots','Coral stripes','Gold scales'],['Body','Jelly','Puffer','Earfin'],['Pearls','One','Two','Three']]
  show('Build the caller',`<div class="trialmain"><div><div class="trialcall">${call(callFor(t.code,t.order[index+9]))}</div>
    <div class="filters">${fields.map(([name,...opts],i)=>`<label>${name}<select data-trait="${i}"><option value="-1">Choose</option>${opts.map((o,j)=>`<option value="${j}" ${t.selection[i]===j?'selected':''}>${o}</option>`).join('')}</select></label>`).join('')}</div></div>
    <div id="preview"></div></div>
    <div class="row">${button('answer',index===17?'Finish test':'Lock in answer '+icon('arrow'),'primary',index,'disabled')}${button('lab','Pause','ghost')}</div>
    <h3 class="caption">Nine confirmed calls</h3>
    <div class="demoGrid">${t.order.slice(0,9).map(id=>`<div class="demo" role="img" aria-label="${animalName(id)}, ${callFor(t.code,id).map(v=>pulseNames[v]).join(', ')}">${note(id,t.code,false)}</div>`).join('')}</div>`,
    `Blind test · Call ${index+1} of 18`,'lab trial')
  updatePreview()
}
function updatePreview(){
  const ready=!trial.selection.includes(-1)
  const v=trial.selection.reduce((n,j)=>n*3+j,0)
  qs('#preview').innerHTML=ready?creature(v):'<span>?</span>'
  qs('#dialog [data-action=answer]').disabled=!ready
}
function answerTrial(index){
  if(trial.finished||index!==trial.answers.length||trial.selection.includes(-1)) return
  trial.answers.push(trial.selection.reduce((n,j)=>n*3+j,0))
  trial.finished=trial.answers.length===18
  trial.selection=[-1,-1,-1]
  trialView()
  if(!trial.finished) modal.querySelector('select').focus({preventScroll:true})
}
function exportTrial(){
  if(!trial?.finished) return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(trial,null,2)],{type:'application/json'}))
  a.download='reef-'+trial.seed+'-'+trial.condition+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
