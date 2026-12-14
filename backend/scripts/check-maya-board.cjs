// Local UI fixture only. Never opens a real socket or microphone.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(20000)
 await p.addInitScript(()=>{
  window.sent=[]
  window.WebSocket=class {
   constructor(url){window.mock=this;this.url=url;this.readyState=1;setTimeout(()=>this.reply({type:'ready'}),10)}
   reply(o){this.onmessage({data:JSON.stringify(o)})}
   send(data){window.sent.push(JSON.parse(data))}
   close(){this.readyState=3}
  }
  navigator.mediaDevices.getUserMedia=async()=>{throw Error('fixture')}
 })
 await p.goto('http://127.0.0.1:5306/board')
 const click=s=>p.click(s)
 const check=async name=>{
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(process.env.BOARD_SHOTS)await p.screenshot({path:'tmp/maya-check/'+name+'.png',fullPage:true,animations:'disabled'})
 }
 await p.waitForSelector('#paper')
 await check('board')
 await click('#hint')
 await click('#next')
 assert(await p.isDisabled('#next'))
 await click('.part:nth-child(2)')
 await click('#next')
 await p.fill('#cost','20');await click('#priceForm button')
 assert(await p.isDisabled('#next'))
 await p.fill('#cost','60');await click('#priceForm button');await click('#next')
 await p.setViewportSize({width:390,height:844})
 await click('[data-mark=shopA]');await p.fill('#gap','2');await click('#shopForm button')
 assert(await p.isDisabled('#next'))
 await click('[data-mark=shopB]');await click('#shopForm button')
 await check('board-mobile')
 await click('#next')
 await p.fill('#why','I doubled £8 to get £16. Shop B saves £2 more.')
 await click('#reason button')
 assert.match(await p.textContent('#feedback'),/complete/)
 await click('#restart')
 assert(await p.evaluate(()=>!window.mock))
 await check('board-phone')
 await p.setViewportSize({width:1366,height:768})
 assert(await p.evaluate(()=>WebSocket.name!== 'WebSocket' && navigator.mediaDevices.getUserMedia.toString().includes('fixture')))
 await click('#play')
 await p.waitForSelector('#answer')
 assert.match(await p.evaluate(()=>mock.url),/board-talk$/)
 await p.evaluate(()=>mock.reply({type:'board',view:'quarters'}))
 await p.waitForSelector('.part')
 const {x,y}=await p.locator('#paper').boundingBox()
 await p.mouse.move(x+25,y+20);await p.mouse.down();await p.mouse.move(x+80,y+90);await p.mouse.up()
 assert(await p.evaluate(()=>!sent.some(m=>m.image)))
 await click('#share')
 assert.match(await p.evaluate(()=>sent.at(-1).image),/^data:image\/png/)
 await click('#undo');assert(await p.isDisabled('#share'))
 await click('#play')
 assert.deepEqual(errors,[])
 console.log('Passed offline lesson, phone layout, simulated voice controls and snapshot sharing.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
