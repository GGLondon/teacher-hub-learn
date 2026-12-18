
const fs=require('fs')
function edit(file,f){const p=__dirname+'/'+file;fs.writeFileSync(p,f(fs.readFileSync(p,'utf8')))}
edit('a.html',s=>s.replace("note:'',","mail:initialMail(),").replace('Mr Twist’s note','all mock messages and receipts').replace(/ <section class="card"><div class="row"><span class="avatar">MT.*?<\/section>/,' ${mailCard()}').replace('<div class="identity"><button','<div class="identity">${teacher?\'\':`<button aria-label="Student messages" class="icon" onclick="showInbox()">${I("Mail",21)}<span id="mailLabel">${unread()||""}</span></button>`}<button'))
edit('c.html',s=>s.replace('class="metrics">','class="metrics">').replace('<section class="card table">','${teacherTools()}<section class="card table">').replace(/<div class="rule"><\/div><label for="message".*?\n/,'`\n').replace(' popup(r.name,body)',` body+=btn('Message '+r.name,'compose('+i+')','primary','Mail')
 popup(r.name,body)`))
edit('build.cjs',s=>s.replace('Lightbulb Circle','Lightbulb Circle Mail PenLine ListChecks').replace("['a','b','c']","['messages','a','b','c']").replace("['messages','a','b','c']","['a','b','c']").replace(".replace('/*icons*/'",".replace('const fresh=',()=>read('messages.html')+'\\nconst fresh=').replace('/*icons*/'"))
edit('style.css',s=>s+`
#mailLabel:not(:empty){font-size:12px;color:var(--amber)}#mailLabel:empty{display:none}.identity .icon{gap:4px}
.msg,.receipt,.latest{border-top:1px solid var(--line);margin-top:14px;padding-top:14px}.copy{white-space:pre-wrap;overflow-wrap:anywhere}
.msg .outline{padding:8px 12px;color:var(--blue)}.receipt{margin:0;padding:10px 0}.tools{margin-bottom:18px;padding:16px 20px}.tools h2{display:flex;align-items:center;gap:10px}
.latest{width:100%;justify-content:space-between;text-align:left;padding:12px 0 0;gap:16px;border-radius:0}
.latest span:first-child{min-width:0}.latest strong{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:15px}.latest .tag{flex:none}
.audience{display:flex;gap:6px;flex-wrap:wrap}.audience button{padding:9px;flex:auto}.audience .active{color:var(--blue);border-color:var(--blue)}
select{display:block;color:var(--txt);font:inherit;background:var(--bg);padding:10px;border:1px solid var(--line);width:100%;border-radius:10px;margin-top:6px}
.people{display:grid;grid-template-columns:1fr 1fr;overflow:auto;max-height:180px;border:1px solid var(--line);border-radius:12px}
.people label{display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px;font-size:15px}.people label:hover{background:var(--soft)}.people input{width:18px;height:18px;accent-color:#2365e6}
dialog{scrollbar-width:thin}dialog textarea{min-height:95px;margin:8px 0 14px}
@media(max-width:550px){dialog{padding:16px}.tools{padding:13px}.tools .primary{min-height:40px;font-size:14px}.tools .row{width:100%;justify-content:space-between}.identity .icon{padding:6px}.brand{gap:5px;font-size:15px}.brand .icon{padding:4px}.audience button{font-size:13px;padding:8px 6px}.latest{gap:6px}.latest .tag{font-size:12px}.msg .line{gap:4px}.people label{font-size:13px}.identity .avatar{display:none}}
`)
edit('test.cjs',s=>s.replace("await p.fill('#message'", "await click('Message Alex G')\nawait p.fill('#message'").replace("await click('Save note in preview')",`await click('Send to Alex G')
await click('View as Alex')
await p.locator('dialog .msg').first().getByRole('button').click()
await p.locator('dialog [aria-label="Close"]').click()`))

