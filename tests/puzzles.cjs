const vm = require('node:vm')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const read = p => fs.readFileSync(path.join(__dirname,'..',p),'utf8')
const data = read('Signal Reef.html').match(/const reefData=(.+);/)[1]
const ctx = vm.createContext({})
vm.runInContext('const reefData='+data+';\n'+read('game/life.js')+'\n'+read('game/model.js')+
  '\nObject.assign(globalThis,{examples,levels,parts,callFor,visibleCall,resolve,fresh,reefData})',ctx)
const {examples,levels,parts,callFor,visibleCall,resolve,fresh,reefData}=ctx
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
const possible=[]
for (const order of permutations)
  for(const a of permutations) for(const b of permutations) for(const c of permutations)
    possible.push(Array.from({length:27},(_,id)=>order.map((trait,j)=>[a,b,c][j][parts(id)[trait]])))

let puzzles=0,undos=0
for (const [reef,{code}] of reefData.play.entries()) {
  let s=fresh(reef)
  const solutions=possible.filter(m=>examples.every(id=>m[id].join('')===callFor(code,id).join('')))
  assert.equal(solutions.length,1,'four notes must identify one unique grammar')
  const grammar=solutions[0]
  for(const level of levels){
    const target=level.target
    const visible=visibleCall(code,level)
    assert(!examples.includes(target))
    if(level.choices) {
      const answers=level.choices.filter(id=>visible.every((x,i)=>x===null||x===grammar[id][i]))
      assert.equal(answers.length,1)
      assert.equal(answers[0],target)
      for(const id of level.choices.filter(x=>x!==target)){
        s=resolve(s,'guess',id)
        assert.equal(resolve(s,'next'),s)
        assert.equal(resolve(s,'guess',id),s)
      }
      s=resolve(s,'guess',target)
    } else {
      for(const pulse of grammar[target]){
        for(const p of [0,1,2]){
          assert.deepEqual(resolve(resolve(s,'pulse',p),'undo'),s)
          ++undos
        }
        s=resolve(s,'pulse',pulse)
      }
      s=resolve(s,'send')
    }
    assert.equal(s.attempts.at(-1),target)
    const next=resolve(s,'next')
    assert.equal(next.round,s.round+1)
    s=next
    ++puzzles
  }
  assert.equal(s.wins.length,9)
  assert.deepEqual(resolve(s,'reset'),fresh(reef))
}
for(const d of reefData.blind) assert.deepEqual([...d.code].sort((a,b)=>a-b),Array.from({length:27},(_,i)=>i))
console.log(reefData.play.length,'guided dialects,',possible.length,'grammars searched per dialect,',puzzles,'unique solutions,',undos,'exact undo checks,',reefData.blind.length,'blind dictionaries verified.')
