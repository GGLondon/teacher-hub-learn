const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage()
  p.setDefaultTimeout(45000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>['file:','data:','http://127.0.0.1:5286/'].some(x=>r.request().url().startsWith(x))?r.continue():r.abort())
  for(const [role,title] of Object.entries({alex:'Percentage discounts',jaz:'My students',mia:'Choosing a quotation',aya:'My students'})){
   await p.goto('http://127.0.0.1:5286/learn/?as='+role,{timeout:90000})
   assert.equal(await p.locator('h1').innerText(),title)
   if(title==='My students'){
    const name=role==='jaz'?'Alex':'Mia'
    await p.getByRole('button').filter({hasText:name}).first().click()
    await p.waitForFunction(n=>document.querySelector('h1').innerText===n,name)
   }
   console.log(role,'passed')
  }
  await p.goto(pathToFileURL('output/learn-preview/Maya.html').href)
  await p.waitForSelector('#play:enabled')
  await p.click('#play')
  await p.waitForFunction(()=>document.querySelector('audio').currentTime>0.2)
  assert.deepEqual(errors,[])
  console.log('Offline portrait and recorded playback passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
