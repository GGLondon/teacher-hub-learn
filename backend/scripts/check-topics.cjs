// No live connections. Exercise the same board payloads as a speech call.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {write}=require('./writing.cjs')
const {formula}=require('./maths.cjs')
const examples={
 graph:['-4,4,-5,12','x²-4','2*x'],
 coordinates:['-5,5,-5,5','-2,1,A','1,4,B','2,-1,C','-2,1'],
 scatter:['0,10,0,25','1,4','4,10','8,17'],
 bars:['April,8','May,12','June,7'],
 strip:['Blue,2','Gold,5'],pie:['A,20','B,12','C,18'],
 fraction:['1,2','2,4','3,6'],number_line:['-4,4','-3,A','2,B'],
 table:['n,1,2,3,4','Term,3,7,11,?'],
 tree:['Red,2/5','Blue,3/5','Red,1/4','Blue,3/4','Red,2/4','Blue,2/4'],
 venn:['A','B','12','3','8','7'],
 sketch:['line,100,190,100,35','line,100,35,340,190','line,340,190,100,190','text,65,120,3 cm','text,220,216,4 cm','text,240,90,?'],
 working:[]
}
assert.equal(formula('-x²+2x+3')(4),-5)
assert.equal(formula('sqrt(9)+2^3^2')(0),515)
assert(Math.abs(formula('sin(x)')(30)-.5)<1e-9)
assert.throws(()=>formula('alert(1)'))
assert.throws(()=>formula('x; process.exit()'))
assert(write('teach_topic',{topic:'Graph',visual:'graph',data:['1,1,2,2','x'],question:'Try again?'}).needsRepair)
async function check(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:.7})
  const errors=[]
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.sent=[]
   window.WebSocket=class{
    constructor(url){window.mock=this;this.url=url;this.readyState=1;setTimeout(()=>this.reply({type:'ready'}),20)}
    send(v){if(typeof v==='string')sent.push(JSON.parse(v))}
    reply(m){this.onmessage({data:JSON.stringify(m)})}
    close(){this.readyState=3}
   }
   navigator.mediaDevices.getUserMedia=async()=>{throw Error('fixture')}
  })
  await p.goto('http://127.0.0.1:5306/board#maths')
  await p.waitForSelector('.topic-choice')
  await p.screenshot({path:'tmp/topics-home.png'})
  await p.fill('.topic-choice input','Quadratic graphs')
  await p.click('.topic-choice button')
  assert(await p.evaluate(()=>!window.mock))
  await p.click('#play')
  await p.waitForFunction(()=>sent.some(m=>m.type==='message'&&m.text.includes('Quadratic graphs')))
  assert.match(await p.evaluate(()=>mock.url),/maths-talk$/)
  for(const width of [1366,390]){
   await p.setViewportSize({width,height:width===390?844:768})
   for(const [visual,data] of Object.entries(examples)){
    const graph=visual==='graph'
    const work=write('teach_topic',{topic:graph?'Quadratic graphs':visual,visual,data,
     steps:graph?['Look for where the blue curve crosses the x-axis.']:['Try the next step.'],
     question:graph?'Which two values of x make y equal to zero?':'What do you notice?'})
    assert.equal(work.visual,visual)
    await p.evaluate(work=>mock.reply({type:'writing',work}),work)
    await p.waitForSelector('.math-prompt')
    assert.equal(await p.textContent('.live-work h2'),work.title)
    if(!['working','table'].includes(visual))assert(await p.isVisible('.maths-card svg'))
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),visual)
    if(graph||visual==='tree')await p.screenshot({path:'tmp/topics-'+visual+width+'.png',fullPage:true})
   }
  }
  await p.click('#resumeTask')
  assert(await p.isVisible('#example'))
  await p.click('#play')
  assert.deepEqual(errors,[])
  console.log('All 13 board types, desktop and mobile, safe expressions, topic selection and return passed.')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
