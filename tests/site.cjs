// Compare the actual hosted pages with the static build. No credentials required.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {Resolver} = require('node:dns').promises
const base = new URL(process.argv[2] || 'https://signal-reef.leap-forward.ca/')
const out = process.argv[3]

async function main(){
  const args=[]
  if(process.env.CHECK_PUBLIC_DNS){
    const resolver = new Resolver()
    resolver.setServers(['1.1.1.1'])
    const [address]=await resolver.resolve4(base.hostname)
    console.log('Public DNS',base.hostname,address)
    args.push('--host-resolver-rules=MAP '+base.hostname+' '+address)
  }
  const browser = await chromium.launch({args})
  try{
    const p=await browser.newPage({reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(String(e)))
    p.setDefaultTimeout(12000)
    if(out)fs.mkdirSync(out,{recursive:true})
    for(const name of ['first-light.png','reef.png','reef.svg','first-light.html','index.html']){
      const resp=await p.goto(new URL(name==='index.html'?'':name,base).href)
      assert.equal(resp.status(),200)
      const body=await resp.body()
      const expected=fs.readFileSync(path.resolve(__dirname,'../dist',name))
      console.log(name,resp.status(),resp.headers()['content-type'],body.length,'bytes',body.equals(expected)?'exact':'modified in transit')
      if(!body.equals(expected))assert.fail('Unexpected object '+name)
    }
    assert.equal(await p.locator('.choice').count(),3)
    await p.keyboard.press('3')
    assert.equal(await p.locator('.right').count(),1)
    await p.click('[data-action=next]')
    await p.click('#labButton')
    assert.equal(await p.locator('#dialog .source a').getAttribute('href'),'https://github.com/26medias/signal-reef')
    await p.keyboard.press('Escape')
    for(const [width,height] of [[1366,850],[900,780],[390,844],[320,700]]){
      await p.setViewportSize({width,height})
      for(const page of ['game','experiment']){
        await p.waitForTimeout(220)
        const fits=await p.evaluate(()=>{
          const boxes=[...document.querySelectorAll('.brand,nav,.switch')].map(e=>e.getBoundingClientRect())
          return boxes.every(b=>b.left>=0 && b.right<=innerWidth+1) &&
            (boxes[0].right<=boxes[1].left || boxes[0].bottom<=boxes[1].top)
        })
        assert(fits,'Header overlap at width '+width)
        if(out)await p.screenshot({path:path.join(out,page+'-'+width+'.png'),fullPage:true})
        if(page==='experiment'){
          assert.equal(new URL(p.url()).pathname,'/first-light.html')
          await p.check('#guest')
          assert.match(await p.locator('#teams article:last-child p').innerText(),/3 of 9/)
          await p.click('#study')
          assert.match(await p.locator('#dialog .source a').getAttribute('href'),/signal-reef\/tree\/main\/dawn$/)
          await p.keyboard.press('Escape')
        }else assert.match(await p.locator('main .eyebrow').innerText(),/02/)
        await p.click('.switch')
      }
    }
    const missing=await p.goto(new URL('missing-page-check',base).href)
    assert.equal(missing.status(),404)
    if(base.protocol==='https:')assert.match(await p.title(),/Signal lost/)
    assert.deepEqual(errors,[])
    console.log('Game, saved progress, navigation, guest inference, research links, 404 and layouts passed.')
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
