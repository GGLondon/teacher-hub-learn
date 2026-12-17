// Shared presentation preferences only. No session or student data.
export function theme(light) {
 document.documentElement.classList.toggle('light',light)
 try {localStorage.setItem('learn.theme',light?'light':'dark')} catch {}
}
export function preference(key) {
 try {return localStorage.getItem('learn.'+key)} catch {return null}
}
theme(preference('theme')==='light')
export function toggleMenu(expanded,role) {
 document.body.classList.toggle('expanded',expanded)
 if(innerWidth>760){
  try {localStorage.setItem('learn.menu.'+role,expanded?'open':'closed')} catch {}
 }
}
export function menuDefault(role) {
 const saved=preference('menu.'+role)
 return innerWidth>760&&(saved?saved==='open':role==='jaz')
}
