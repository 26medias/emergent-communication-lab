const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const out=process.argv[2]||path.join(__dirname,'../results/screens')
fs.mkdirSync(out,{recursive:true})
async function main(){
  const browser=await chromium.launch()
  try {
    const errors=[]
    const p=await browser.newPage({reducedMotion:'reduce'})
    p.on('pageerror',e=>errors.push(String(e)))
    p.on('request',req=>{if(!req.url().startsWith('file:')) errors.push(req.url())})
    await p.goto(pathToFileURL(path.resolve(__dirname,'../Signal Reef.html')).href)
    const act=(name)=>p.locator('[data-action="'+name+'"]').first()
    const click=async key=>act(key).click({timeout:3000})
    const shot=async name=>p.screenshot({path:path.join(out,name+'.png'),fullPage:true})
    const size=async (width,height)=>{
      await p.setViewportSize({width,height})
      await p.waitForTimeout(230)
      const b=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
      console.log('Viewport',width,height,'content',b.join('x'))
      assert(b[0]<=width)
    }
    for(const [w,h] of [[1280,720],[2560,1080],[1080,2340],[390,844],[360,680],[1366,850]]){
      await size(w,h)
      await shot('game-'+w)
    }
    await click('help')
    assert(await act('close').evaluate(b=>b===document.activeElement))
    await p.keyboard.press('Escape')
    await click('note')
    await click('close')
    await click('hint')
    await click('close')
    await click('guess')
    assert.equal(await p.locator('.wrong').count(),1)
    await click('help')
    await click('restart')
    await click('reset')
    for(let i=0;i<9;i++){
      const [choice,pulses]=await p.evaluate(()=>{
        const lv=levels[state.round]
        return [lv.choices?.indexOf(lv.target),callFor(reefData.play[state.reef].code,lv.target)]
      })
      if(i===3) await shot('gaps')
      if(i===4){
        await p.reload()
        assert.equal(await p.evaluate(()=>state.round),i)
      }
      if(i<6) await p.keyboard.press(String(choice+1))
      else{
        if(i===6){
          await p.keyboard.press('2')
          await p.keyboard.press('Backspace')
          for(const v of pulses) await p.keyboard.press(String((v+1)%3+1))
          await click('send')
          assert.equal(await p.evaluate(()=>state.draft.length),0)
          await shot('compose')
        }
        for(const v of pulses) await p.keyboard.press(String(v+1))
        await p.keyboard.press('Enter')
      }
      assert.equal(await act('next').count(),1)
      await click('next')
    }
    await shot('finish')
    await click('new')
    assert.equal(await p.evaluate(()=>state.reef),1)
    await click('lab')
    await shot('research')
    for(const [key,value] of Object.entries({q:'3',heat:'0.6',learner:'vote',count:'2'})){
      await p.selectOption('[data-setting='+key+']',value)
    }
    assert.equal(await p.locator('.barrow').count(),6)
    assert((await p.locator('#chart').innerText()).includes('21 unfamiliar calls'))
    await click('replay')
    assert.equal(await p.locator('#comparison table').count(),2)
    assert.equal(await p.locator('#comparison table').last().locator('td').filter({hasText:'100'}).count(),3)
    await shot('replay')
    await p.selectOption('#seed','3004')
    await p.locator('#scrub').fill('24')
    assert.equal(await p.locator('#comparison table').first().locator('td').filter({hasText:'100'}).count(),3)
    await p.locator('#dialog [data-action="lab"]').click()
    await click('blindIntro')
    await click('startTrial')
    await shot('trial')
    await size(390,844)
    await shot('trial-mobile')
    for(let i=0;i<18;i++){
      if(i===2){
        await p.keyboard.press('Escape')
        await click('lab')
        await click('blindIntro')
      }
      const v=await p.evaluate(()=>parts(trial.order[trial.answers.length+9]))
      for(let j=0;j<3;j++) await p.locator('select[data-trait]').nth(j).selectOption(String(v[j]))
      await click('answer')
    }
    assert.equal(await p.locator('#modalTitle').textContent(),'18 of 18 calls matched')
    const [download]=await Promise.all([p.waitForEvent('download'),click('export')])
    const log=JSON.parse(fs.readFileSync(await download.path()))
    assert.deepEqual(log.order.slice(9),log.answers)
    assert.deepEqual(errors,[])
    console.log('Help, note, hint, mistake, reset, resume, all nine rounds, research filters, 18 blind calls, pause, export, no network requests: passed.')
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
