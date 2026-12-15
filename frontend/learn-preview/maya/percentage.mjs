// Shared by the local practice board and the voice tool. Work in whole pennies.
export const money=p=>'£'+(p/100).toFixed(p%100?2:0)
export function picture({price,percent,method,step=1}){
 const p=Math.round(price*100)
 if(!Number.isFinite(price)||price<=0||price>9999||Math.abs(p-price*100)>1e-6||
    !Number.isInteger(percent)||percent<5||percent>95||percent%5||p%20||
    !Number.isInteger(step)||step<1||step>4||!['halves','money','tens'].includes(method))return
 const saving=p*percent/100
 const cost=p-saving
 const stages=[]
 const add=(question,answer,tip,parts,highlight,labels)=>stages.push({question,answer,tip,parts,highlight,labels})
 const pay=()=>add('How much goes to the shop?',cost,'Set aside the saving. Count the blue money left to pay.',100,percent,
  [money(saving)+' saved','£? to pay'])
 if(method==='money'){
  if(percent===25){
   add('Which amount do you keep?',saving,'One of the four equal amounts stays in your pocket.',4,1,Array(4).fill(money(p/4)))
  }else{
   add('How much stays in your pocket?',saving,'The mint part is the amount you save.',100,percent,[money(saving)+' off','To pay'])
  }
 }else if(method==='halves'&&percent===25){
  add('What’s half of '+money(p)+'?',p/2,'Imagine sharing the price equally between two people.',2,1,['One half','Other half'])
  add('Now halve '+money(p/2)+'. How much is 25%?',saving,'Split the first half into two equal pieces.',4,1,[money(p/2),money(p/2)])
 }else if(method==='tens'){
  add('How much is 10% of '+money(p)+'?',p/10,'Divide the whole price by ten.',10,1,['10%','90%'])
  if(percent%10)add('What’s half of '+money(p/10)+'? That’s 5%.',p/20,'Split the 10% piece in two.',20,1,['5%','95%'])
  if(![5,10].includes(percent)){
   const n=Math.floor(percent/10)
   add('How much do you save at '+percent+'% off?',saving,
    'Use '+n+' × '+money(p/10)+(percent%10?' plus '+money(p/20):'')+'.',100,percent,
    [n+' × 10%'+(percent%10?' + 5%':''),'Remaining price'])
  }
 }else return
 pay()
 const stage=stages[step-1]
 if(!stage)return
 return {title:money(p)+' jacket · '+percent+'% off',method,price,percent,step,total:stages.length,
  ...stage,answerPounds:money(stage.answer),lines:[]}
}
