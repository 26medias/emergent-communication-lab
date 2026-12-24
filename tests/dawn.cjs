const {chromium}=require('playwright')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const out=process.argv[2]||path.join(__dirname,'../results/screens')
fs.mkdirSync(out,{recursive:true})
async function main(){
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(String(e)))
    p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
    await p.goto(pathToFileURL(path.resolve(__dirname,'../First Light.html')).href)
    const shot=async name=>p.screenshot({path:path.join(out,name+'.png'),fullPage:true})
    assert.deepEqual(errors,[])
    for(const [width,height] of [[1280,720],[390,844],[360,690],[1366,850]]){
      await p.setViewportSize({width,height})
      await p.waitForTimeout(250)
      const dims=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
      console.log(width,height,'->',dims)
      assert(dims[0]<=width)
      await shot('first-'+width)
    }
    await p.click('#study')
    await shot('results')
    await p.keyboard.press('Escape')
    await p.click('#about')
    await p.click('dialog [data-action=close]')
    await p.click('#specimens button:nth-child(3)')
    assert.equal(await p.evaluate(()=>choice),2)
    await p.keyboard.press('8')
    assert.equal(await p.evaluate(()=>choice),7)
    for(const pos of [0,1,2,-1]){
      await p.click('[data-action=erase][data-value="'+pos+'"]')
      assert.equal(await p.evaluate(()=>block),pos)
    }
    await p.check('#guest')
    await shot('guests')
    assert.equal(await p.locator('#guestLabel').textContent(),'Use listeners from run 9002')
    assert.equal(await p.locator('#teams article:last-child p').textContent(),'3 of 9 correct')
    await p.selectOption('#run','9012')
    assert.equal(await p.locator('#guestLabel').textContent(),'Use listeners from run 9001')
    await p.uncheck('#guest')
    assert.equal(await p.evaluate(()=>run),'9012')
    const pred=await p.evaluate(()=>{
      let a=[]
      for(const [seed,both] of Object.entries(study.models))
        for(const key of ['base','roles'])
          for(let id=0;id<27;id++)
            for(let i=-1;i<3;i++)a.push([Number(seed),key,id,i,exchange(id,both[key],i).guess])
      return a
    })
    fs.writeFileSync(path.join(out,'guesses.json'),JSON.stringify(pred))
    assert.equal(pred.length,2592)
    assert.deepEqual(errors,[])
    console.log('First Light browser controls, offline use and 2,592 neural predictions passed.')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
