// At runtime the two partners share only hard integer pulse IDs. No precomputed
// predictions or hidden animal numbers are passed into the listener.
function infer(values,weights,offset=0){
  const dense=(v,w,b)=>b[0].map((bias,j)=>v.reduce((y,x,i)=>y+x*w[i][j],bias))
  const onehot=values.flatMap(x=>[0,1,2].map(i=>Number(i===x)))
  const h=dense(onehot,weights[offset],weights[offset+1]).map(Math.tanh)
  const logits=dense(h,weights[offset+2],weights[offset+3])
  return [0,3,6].map(i=>{
    const z=logits.slice(i,i+3)
    return z.indexOf(Math.max(...z))
  })
}
function exchange(id,weights,erased=-1,receiver=weights){
  const message=infer(parts(id),weights)
  if(erased>=0)message[erased]=null
  const guess=infer(message,receiver,4).reduce((t,k)=>3*t+k,0)
  return {message,guess}
}
let run='9001',choice=7,block=-1
const specimens=()=>study.models[run].missing.flatMap((b,a)=>[0,1,2].map(p=>9*a+3*b+p))
function portrait(id){
  return `<div class="creature" role="img" aria-label="${animalName(id)}">${creature(id)}</div>`
}
function redraw(){
  const ids=specimens(), animal=ids[choice], m=study.models[run]
  const next=Number(run)===9012?9001:Number(run)+1
  const other=qs('#guest').checked?study.models[next]:m
  qs('#guestLabel').textContent='Use listeners from run '+next
  const rows=['base','roles'].map((key,i)=>{
    const weights=m[key]
    const {message,guess}=exchange(animal,weights,block,other[key])
    const score=ids.filter(id=>exchange(id,weights,block,other[key]).guess===id).length
    const ok=animal===guess
    return `<article><h2>${i?'Consistent roles':'Free choice'}</h2>
      <div class="pulsebox">${call(message)}</div>${portrait(guess)}
      <div class="status ${ok?'correct':'miss'}">${icon(ok?'check':'close')}${ok?'Match':'Miss'}</div>
      <p>${score} of 9 correct</p></article>`
  })
  qs('#teams').innerHTML=`<article class="input"><h2>You show</h2>
    <div class="pulsebox"><span class="fieldid">Specimen 0${choice+1}</span></div>${portrait(animal)}
    <div class="status">${coats[parts(animal)[0]][0]} ${bodies[parts(animal)[1]]}</div>
    <p>${parts(animal)[2]+1} pearl${parts(animal)[2]?'s':''}</p></article>`+rows.join('')
  const caption=Array.from(qs('#teams').querySelectorAll('.status')).map(e=>e.textContent)
  qs('#teams').setAttribute('aria-label',caption.join(', '))
  qs('#specimens').innerHTML=ids.map((id,j)=>button('animal',creature(id),'specimen',j,
    `aria-label="Choose ${animalName(id)}" aria-pressed="${j===choice}"`)).join('')
  qs('#blocks').innerHTML=['None','First','Middle','Last'].map((name,j)=>button('erase',name,'',j-1,`aria-pressed="${j-1===block}"`)).join('')
}
const dialog=qs('#dialog')
function show(title,body){
  dialog.innerHTML=button('close',icon('close'),'circle close','','aria-label="Close"')+
    `<div class="label">First Light</div><h2 id="modalTitle">${title}</h2>`+body+
    button('close','Back to the reef')
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  qs('#dialog .close').focus({preventScroll:true})
}
function explain(){
  show('Two teams, one test',`<p>Each team has two small neural networks. The sender sees a coat, body and pearl count. It sends three symbols. The listener sees only the symbols and tries to reconstruct all three traits. Both teams started with the same random weights.</p>
    <p><b>During training</b> they saw pairs of traits, such as a mint coat and two pearls. The third trait was blank and the answer to it was ignored. Three coat and body pairings never appeared at all. Each pairing comes with three possible pearl counts, giving the nine tests below.</p>
    <p><b>Free choice</b> learned by communicating. <b>Consistent roles</b> had an extra incentive to keep each trait in one pulse position and avoid sharing that position with another trait. It still had to choose the order and symbols.</p>
    <p>Choose an animal to send it to both teams. The pictures below their calls show their actual guesses. Block a pulse to see which detail changes. The scores cover all nine animals with the current setting. Change the run to change both teams and their test set.</p>
    <p>Switch to guest listeners to keep the senders and borrow the listeners from the next run. Each listener has the same training rule as its sender. The nine test animals come from the sender’s run.</p>
    <p>Each network has 617 learned parameters. This file runs their saved weights in your browser. No remote model or data collection.</p>`)
}
function findings(){
  const pct=r=>(100*Number(r)).toFixed(1)+'%'
  const data=study.results
  const rows=[3,4,5,6].map(q=>{
    const a=data['roles'+q+'-base'],b=data['roles'+q+'-roles']
    return `<tr><td>${q**3}</td><td>${pct(a.reference_test)}</td><td>${pct(b.reference_test)}</td><td>${b.perfect_runs} / ${b.runs}</td></tr>`
  }).join('')
  show('Did it scale?',`<p>How often did the listener get the entire animal right when its coat and body had never appeared together? These averages cover every run trained with a random pulse erased two thirds of the time. All test calls were intact.</p>
    <table><thead><tr><th>Animals</th><th>Free<br>choice</th><th>Consistent<br>roles</th><th>Perfect<br>teams*</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="foot">* Teams with the extra rule that got every animal in their world right.</p>
    <p>In the 64-animal world, shuffling the trait labels used for the extra rule cut the score to <b>${pct(data['roles4-scrambled'].reference_test)}</b>. The rule makes use of knowing which trait changed. It gives a strong clue about the structure of the solution.</p>
    <p><b>Would another team understand?</b> With the extra rule in the 64-animal world, teams averaged 99.8% with their own listeners across all animals. Swapping listeners between runs gave just 1.54%, close to the 1.56% from uniform guessing.</p>
    <p>The main view uses the first 12 paired runs in the smallest world. Each team practiced 24 two-trait prompts. During training the radio passed a third of calls intact and erased a random pulse on the rest.</p>
    <p>All results are simulations on synthetic traits. These are learned communication codes. The study does not establish anything about animal communication or human language learning.</p>`)
}
qs('#guest').onchange=redraw
qs('#study').innerHTML=icon('lab')+'Results'
qs('#study').onclick=findings
qs('#about').innerHTML=icon('help')
qs('#about').onclick=explain
qs('#run').innerHTML=Object.keys(study.models).map(k=>`<option>${k}</option>`).join('')
qs('#run').onchange=e=>{run=e.target.value;redraw()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]')
  if(!b)return
  const action=b.dataset.action
  if(action==='close')return dialog.close()
  const focused=b.matches(':focus-visible')
  if(action==='animal')choice=Number(b.dataset.value)
  if(action==='erase')block=Number(b.dataset.value)
  redraw()
  if(focused)qs(`[data-action="${action}"][aria-pressed=true]`)?.focus({preventScroll:true})
})
document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return
  if(!/^[1-9]$/.test(e.key))return
  choice=Number(e.key)-1
  redraw()
})
let resize
addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(seascape,120)})
seascape()
redraw()
