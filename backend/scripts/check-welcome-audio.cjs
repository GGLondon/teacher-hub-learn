const assert=require('node:assert/strict')
const audio=require('./welcome-audio.cjs')
const ui=require('./class-ui.cjs')
new Function(ui.voice)
assert.ok(!ui.voice.includes('/class/listen'))
function read(range){
 const result={}
 audio({headers:{range}},{writeHead(status,headers){Object.assign(result,{status,headers})},end(bytes){result.bytes=bytes}})
 return result
}
const full=read()
assert.equal(full.status,200)
assert.equal(full.headers['Content-Type'],'audio/mpeg')
assert.equal(full.bytes.length,824016)
assert.equal(require('node:crypto').createHash('sha256').update(full.bytes).digest('hex'),'9af61dbc8502801ff4ce966d117277abc2dea68c0db4a59b0309e878c6df9017')
const part=read('bytes=0-1')
assert.equal(part.status,206)
assert.deepEqual(part.bytes,full.bytes.subarray(0,2))
assert.equal(read('bytes=824016-').status,416)
assert.deepEqual(read('bytes=2-').bytes,full.bytes.subarray(2))
console.log('Original recording and range playback passed')
