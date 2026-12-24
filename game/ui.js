const qs = selector => document.querySelector(selector)
const icons = {
  book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
  lab:'M9 3H15M10 3V10L4 19Q3 21 6 21H18Q21 21 20 19L14 10V3M7 15C12 12 13 17 17 14',
  help:'M8 8C8 2 16 2 16 8C16 12 12 10 12 15M12 19V19.4',
  hint:'M9 18H15M10 22H14M9 15C9 13 5 12 5 8A7 7 0 1 1 19 8C19 12 15 13 15 15',
  arrow:'M4 12H20M14 6L20 12L14 18', check:'M4 12L10 18L20 6',
  close:'M6 6L18 18M18 6L6 18',undo:'M9 6L3 12L9 18M3 12H14C20 12 21 14 21 19',
  reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10'
}
function icon(id){
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`
}
const pulseNames=['ring','peak','wave']
const glyphs=['M27 7a20 20 0 1 1-.01 0','M6 42L27 9L48 42','M4 28Q15 8 27 28T50 28','M8 27h2m16 0h2m16 0h2','']
function call(code) {
  return `<span class="call" role="img" aria-label="${code.map(x=>x===null?'missing':pulseNames[x]||'empty').join(', ')}">`+
    code.map(x=>`<span class="pulse"><svg aria-hidden="true" viewBox="0 0 54 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[x===null?3:x]}"/></svg></span>`).join('')+'</span>'
}
const tail=`<svg aria-hidden="true" viewBox="0 0 126 54" stroke="currentColor" stroke-width="3" stroke-linecap="round">
  ${[2,3,3,6,10,4,14,8,17,36,21,11,22,9,4,7].map((h,i)=>`<path d="M${i*8+3} ${27-h/2}v${h}"/>`).join('')}</svg>`
function button(action,caption,cls='primary',data='',attrs=''){
  return `<button class="${cls}" data-action="${action}" data-value="${data}" ${attrs}>${caption}</button>`
}
function note(id,dialect,expand=true){
  const content=creature(id)+icon('arrow')+call(callFor(dialect,id))
  return expand?button('note',content,'note',id,`aria-label="Inspect ${animalName(id)}. ${callFor(dialect,id).map(x=>pulseNames[x]).join(', ')}"`):`<div class="note">${content}</div>`
}
const modal=qs('#dialog'), play=qs('#play')
let state=fresh()
try {
  const saved=JSON.parse(localStorage.getItem('reef-v1'))
  if(saved && reefData.play[saved.reef] && saved.wins.length===saved.round && saved.round<=9) state=saved
} catch {}
function change(action,value){
  const updated=resolve(state,action,value)
  if(updated===state) return
  state=updated
  try { localStorage.setItem('reef-v1',JSON.stringify(state)) } catch {}
  draw(action)
}
function show(title,content,tag='Signal Reef',cls=''){
  modal.className=cls
  modal.innerHTML=button('close',icon('close'),'circle close','','aria-label="Close"')+`<div class="label">${tag}</div><h2 id="modalTitle">${title}</h2>${content}`
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
  qs('#dialog .close').focus({preventScroll:true})
}
function inspect(id) {
  show(animalName(id).replace(/^./,c=>c.toUpperCase()),
    `<div class="large">${creature(id)}${call(callFor(reefData.play[state.reef].code,id))}</div><div class="row">${button('close','Back to the reef')}</div>`,'Field notes')
}
function help(){
  show('Listen with your eyes',`<p>Two simulated partners invented a code for 27 sea creatures. You’re taking over as the listener. Each call has three pulses. Use the four confirmed calls in your field notes to work out what they mean.</p>
    <p><b>Compare two creatures.</b> Look at their coats, their bodies and the number of white pearls on their heads. Whenever just one trait changes, watch which pulse changes with it.</p>
    <p>Tap a creature or press <b>1, 2, 3</b>. A dotted pulse is missing. Later you’ll use the same keys to compose a reply. Press <b>Enter</b> to send or continue, and <b>Backspace</b> to undo a pulse.</p>
    <p>Your progress stays in this browser when local storage is available. There’s no timer or audio.</p>
    <div class="row">${button('close','Back to the reef')}${button('restart',icon('reset')+'Start over','ghost')}</div>`)
}
function hint(){
  if(state.round===9) return
  change('hint')
  const d=reefData.play[state.reef].code
  const lv=levels[state.round], visible=visibleCall(d,lv)
  const traits=['coat','body shape','pearl count']
  const values=[['mint','coral','gold'],bodies,['one pearl','two pearls','three pearls']]
  const compare=[9,3,1]
  const i=[0,2,1,2,0,1,0,2,1][state.round]
  const slot=callFor(d,0).findIndex((v,j)=>callFor(d,compare[i])[j]!==v)
  const left=[0,1,2].find(x=>![callFor(d,0)[slot],callFor(d,compare[i])[slot]].includes(x))
  const tip=`The <b>${['first','middle','last'][slot]}</b> pulse tells you the <b>${traits[i]}</b>. ${pulseNames[callFor(d,0)[slot]]} means ${values[i][0]}, ${pulseNames[callFor(d,compare[i])[slot]]} means ${values[i][1]}, leaving ${pulseNames[left]} for ${values[i][2]}.`
  show('Spot the difference',note(0,d,false)+note(compare[i],d,false)+`<p>${tip}</p>
    <p>${lv.choices?'This time you see <b>'+pulseNames[visible[slot]]+'</b> in that position.':'This creature has the trait <b>'+values[i][parts(lv.target)[i]]+'</b>.'}</p>${button('close','Try it')}`,'Field notes · hint')
}
function draw(action=''){
  const {round,reef,attempts,draft}=state
  const level=levels[round], d=reefData.play[reef].code
  const done=level && attempts.includes(level.target)
  const page=Math.floor(round/3)
  qs('#progress').innerHTML=levels.map((_,i)=>`<i class="${i<round || i===round && done?'past':i===round?'active':''}"></i>`).join('')
  qs('#progress').setAttribute('aria-label',level?`Call ${round+1} of 9`:'All nine solved')
  qs('#notes').innerHTML=`<div class="tools"><h3>${icon('book')}Field notes <small>Confirmed calls</small></h3>
    ${level?button('hint',icon('hint')+'Hint','textbutton','',done?'disabled':''):button('lab','See the research '+icon('arrow'),'textbutton')}</div>
    <div class="notegrid">${examples.map(id=>note(id,d)).join('')}</div>`
  if(!level){
    const wins=state.wins.filter(w=>w.tries===1 && !w.hint).length
    play.innerHTML=`<div class="end"><div class="row">${[7,12,20].map(creature).join('')}</div>
      <div class="eyebrow">Dive complete</div><h1>They understood you.</h1>
      <p>You solved all nine calls, <b>${wins} on the first try without a hint.</b> This dialect came from simulation ${reefData.play[reef].seed}. Now try one picked without checking how easy it is.</p>
      <div class="row">${button('blindIntro','Take the blind test '+icon('arrow'))}${button('new','New dialect','ghost')}</div></div>`
    return
  }
  const title=['Who’s calling?','One pulse is missing','Send a reply'][page]
  let body=`<div class="eyebrow">${names[page]} &nbsp; / &nbsp; 0${round+1} of 09</div><h1>${title}</h1>`
  if(level.choices){
    body+=`<div class="sonar">${tail}${call(visibleCall(d,level))}${tail}</div><div class="choices">`
    for(const [i,id] of level.choices.entries()){
      const wrong=attempts.includes(id) && id!==level.target
      const right=done && id===level.target
      body+=button('guess',`<span class="creature">${creature(id)}</span><span class="key">${right?icon('check'):wrong?icon('close'):i+1}</span>`,
        'choice '+(right?'right':wrong?'wrong':done?'dim':''),id,
        `aria-label="${i+1}. ${animalName(id)}" ${done||wrong?'disabled':''}`)
    }
    body+='</div>'
  }else{
    body+=`<div class="composer"><div class="creature" role="img" aria-label="${animalName(level.target)}">${creature(level.target)}</div>
      <div>${call([...draft,...Array(3-draft.length).fill(4)])}<div class="controls">
      ${[0,1,2].map(v=>button('pulse',call([v]),'ghost',v,`aria-label="${v+1}. ${pulseNames[v]}" ${draft.length>=3?'disabled':''}`)).join('')}
      ${button('undo',icon('undo'),'circle','','aria-label="Undo pulse" '+(done||!draft.length?'disabled':''))}</div></div></div>`
  }
  let message
  if(done){
    const next=round===8?'Finish dive':round%3===2?names[page+1]:'Next call'
    message=`<b>${['That’s the one!','Signal recovered!','Reply received!'][page]}</b>${button('next',next+icon('arrow'))}`
  }else if(level.choices){
    message=attempts.length?'That call belongs to someone else. Try again.':page===1?'Match the two pulses you can see.':'Use your field notes to pick the caller.'
  }else{
    message=`<span>${attempts.length&&!draft.length?'That called a different creature. Try again.':'Choose three pulses in order.'}</span>${button('send','Send '+icon('arrow'),'primary','',draft.length!==3?'disabled':'')}`
  }
  play.innerHTML=body+`<div class="reply" role="status">${message}</div>`
  if(action && action!=='next' && action!=='reset'){
    play.querySelectorAll('.sonar .pulse').forEach(e=>e.style.animation='none')
  }
  if(action && action!=='hint' && document.documentElement.matches(':focus-within')===false){
    const target=done?'next':draft.length===3?'send':action==='guess'?'guess':null
    if(target) play.querySelector(`[data-action="${target}"]:enabled`)?.focus({preventScroll:true})
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]')
  if(!b||b.disabled) return
  const key=b.dataset.action,v=Number(b.dataset.value)
  switch(key){
    case 'note':return inspect(v)
    case 'hint':return hint()
    case 'close':return modal.close()
    case 'help':return help()
    case 'restart':return show('Restart this dive?',`<p>Your score will be cleared. The dialect stays the same.</p><div class="row">${button('reset','Restart')}${button('close','Cancel','ghost')}</div>`)
    case 'reset':modal.close();return change('reset',state.reef)
    case 'new':return change('reset',(state.reef+1)%reefData.play.length)
    case 'replay':return replay()
    case 'lab':return lab()
    case 'blindIntro':return blindIntro()
    case 'startTrial':return startTrial()
    case 'answer':return answerTrial(v)
    case 'export':return exportTrial()
    default:return change(key,v)
  }
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||modal.open||state.round>=9) return
  const lv=levels[state.round]
  if(['1','2','3'].includes(e.key)){
    const i=Number(e.key)-1
    change(lv.choices?'guess':'pulse',lv.choices?lv.choices[i]:i)
  }else if(e.key==='Enter'){
    if(document.activeElement.tagName==='BUTTON') return
    e.preventDefault()
    change(state.attempts.includes(lv.target)?'next':'send')
  }else if(e.key==='Backspace'&&!lv.choices){
    e.preventDefault()
    change('undo')
  }
})
qs('#labButton').innerHTML=icon('lab')+'Research'
qs('#helpButton').innerHTML=icon('help')
qs('#drift').innerHTML=Array.from({length:32},(_,i)=>`<i style="left:${(i*57)%100}%;top:${(i*31)%100}%;animation-delay:-${i%17}s"></i>`).join('')
seascape()
let resizeTimer
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(seascape,120)
})
draw()
