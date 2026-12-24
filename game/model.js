// The field notes are the only demonstrations needed for every dive.
const examples=[0,9,3,1]
const levels=[
  {target:12, choices:[6,12,18]},
  {target:4, choices:[4,3,1]},
  {target:25, choices:[16,22,25]},
  {target:11, choices:[13,26,11], missing:1},
  {target:21, choices:[21,12,20], missing:2},
  {target:16, choices:[13,16,15], missing:0},
  {target:10}, {target:23}, {target:8}
]
const names=['The shallows','Broken signals','Talk back']
function callFor(dialect,id) { return parts(dialect.indexOf(id)) }
function visibleCall(dialect,level) {
  const code=callFor(dialect,level.target)
  if(level.missing!==undefined) {
    // Hide the position encoding the specified trait, wherever it emerged.
    const other=level.target+(parts(level.target)[level.missing]===2?-1:1)*[9,3,1][level.missing]
    const index=callFor(dialect,other).findIndex((v,i)=>code[i]!==v)
    code[index]=null
  }
  return code
}
function fresh(reef=0) {
  return {reef,round:0,attempts:[],hint:false,history:[],draft:[],wins:[]}
}
function resolve(s,action,value) {
  const level=levels[s.round], dialect=reefData.play[s.reef].code
  if(action==='reset') return fresh(value ?? s.reef)
  if(!level) return s
  const done=s.attempts.includes(level.target)
  if(action==='next' && done) {
    return {...fresh(s.reef),round:s.round+1,wins:[...s.wins,{tries:s.attempts.length,hint:s.hint}]}
  }
  if(done) return s
  if(action==='hint') return {...s,hint:true}
  if(level.choices && action==='guess' && level.choices.includes(value) && !s.attempts.includes(value)){
    return {...s,attempts:[...s.attempts,value]}
  }
  if(level.choices) return s
  if(action==='pulse' && [0,1,2].includes(value) && s.draft.length<3)
    return {...s,draft:[...s.draft,value],history:[...s.history,s.draft]}
  if(action==='undo' && s.history.length)
    return {...s,draft:s.history.at(-1),history:s.history.slice(0,-1)}
  if(action==='send' && s.draft.length===3){
    const id=dialect[s.draft[0]*9+s.draft[1]*3+s.draft[2]]
    return {...s,attempts:[...s.attempts,id],draft:id===level.target?s.draft:[],history:[]}
  }
  return s
}
