const fs=require('fs')
const dir='frontend/learn-preview/maya/'
const read=n=>fs.readFileSync(dir+n,'utf8')
const embed=n=>'data:'+(n.endsWith('png')?'image/png':'audio/wav')+';base64,'+fs.readFileSync(dir+n).toString('base64')
const script=JSON.parse(read('voice/script.json').replace(/^\uFEFF/,''))
const data={a:embed('a.png'),b:embed('b.png')}
for(const k of Object.keys(script))data[k]=embed('voice/'+k+'.wav')
const js='const media='+JSON.stringify(data)+';\n'+read('face.js').replaceAll('export function','function')+'\n'+read('lesson.js').replace(/^import .*$/m,'').replace("'./voice/'+k+'.wav'",'media[k]').replace("'./'+k+'.png'",'media[k]').replace("await (await fetch('./voice/script.json')).json()",JSON.stringify(script))
const html=read('index.html').replace('<link rel="stylesheet" href="./lesson.css">',()=>'<style>'+read('lesson.css').replace('./a.png',data.a)+'</style>').replace('<script type="module" src="./lesson.js"></script>',()=>'<script type="module">'+js+'</script>')
fs.mkdirSync('output/learn-preview',{recursive:true})
fs.writeFileSync('output/learn-preview/Maya.html',html)
