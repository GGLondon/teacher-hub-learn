const fs=require('fs'),react=require('react'),render=require('react-dom/server').renderToStaticMarkup,L=require('lucide-react')
const read=n=>fs.readFileSync(__dirname+'/'+n,'utf8')
const icons={}
for(const n of 'Home BookOpen ArrowRight Search Drama Check ChevronRight Clock Highlighter Waves Target X Map RotateCcw Menu Users GraduationCap Sun Moon ArrowLeft CheckCircle2 Lightbulb Circle Mail PenLine ListChecks'.split(' ')){
if(!L[n])throw Error(n)
icons[n]=render(react.createElement(L[n]))
}
const html=['a','b','c'].map(n=>read(n+'.html')).join('\n').replace('const fresh=',()=>read('messages.html')+'\nconst fresh=').replace('/*icons*/',JSON.stringify(icons)).replace('/*styles*/',read('style.css')).replace('<!--stage-->',read('stage.svg'))
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('output/English preview/Reading with Laura.html',html)
