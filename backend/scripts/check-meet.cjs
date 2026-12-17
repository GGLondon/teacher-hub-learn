// Offline only. Stub the voice transport and microphone before opening the page.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {write}=require('./writing.cjs')
const {clean}=require('./meet.cjs')
assert.deepEqual(clean({goal:'Resit',other:'Ignored',interest:'12345678'}),{goal:'Resit'})
async function check(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:.65})
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>{throw e})
  await p.addInitScript(()=>{
   window.WebSocket=class{
    constructor(url){window.mock=this;this.url=url;this.readyState=1;setTimeout(()=>this.reply({type:'ready'}),20)}
    send(v){if(typeof v==='string'&&JSON.parse(v).type==='begin')window.begin=JSON.parse(v).text}
    reply(m){this.onmessage({data:JSON.stringify(m)})}
    close(){this.readyState=3}
   }
   navigator.mediaDevices.getUserMedia=async()=>{throw Error('fixture')}
  })
  await p.goto('http://127.0.0.1:5307/board#meet')
  await p.waitForSelector('.greeting')
  for(const width of [390,1366]){
   await p.setViewportSize({width,height:width===390?844:768})
   await p.screenshot({path:'tmp/meet'+width+'.png',fullPage:true})
   assert(await p.evaluate(()=>!window.mock&&document.documentElement.scrollWidth<=innerWidth))
  }
  assert(!await p.isVisible('.board'))
  await p.click('#play')
  await p.waitForFunction(()=>window.begin?.includes('First visit'))
  assert.match(await p.evaluate(()=>mock.url),/meet-talk$/)
  await p.evaluate(()=>mock.reply({type:'learning',notes:{interest:'Cars'}}))
  await p.evaluate(work=>mock.reply({type:'writing',work}),write('teach_topic',{topic:'Garage',visual:'working',data:[],steps:[],question:'What is 10% of £150?'}))
  await p.waitForSelector('.math-prompt')
  await p.click('#play')
  await p.reload()
  await p.click('.my-notes')
  assert.equal(await p.inputValue('[name=interest]'),'Cars')
  await p.fill('[name=interest]','Bikes')
  await p.click('.journey .primary')
  await p.click('#play')
  await p.waitForFunction(()=>window.begin?.includes('Returning visit')&&begin.includes('Bikes'))
  await p.click('#play')
  await p.click('.my-notes')
  p.once('dialog',d=>d.accept())
  await p.click('.reset')
  await p.waitForSelector('text=Welcome, Alex')
  console.log('First visit, notes, board, return and reset passed')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
