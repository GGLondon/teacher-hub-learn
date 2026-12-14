// Speech shapes: jaw opening, lip rounding, tooth visibility. SAPI viseme indices.
const shapes = [[0,0,0],[.68,0,.8],[1,.03,.9],[.7,.63,.45],[.47,0,.86],[.34,.22,.6],[.32,-.12,1],[.32,1,.22],[.62,.94,.28],[.71,.43,.6],[.59,.45,.72],[.75,0,.82],[.46,.02,.58],[.34,.47,.53],[.41,0,1],[.18,-.08,1],[.25,.45,.95],[.25,0,.95],[.14,.03,1],[.27,.03,1],[.38,.1,.82],[0,.17,0]]
export function timeline(rows){
  // Windows speech offsets use a different sample rate. Accumulate the individual durations.
  let t=0
  return rows.map(([,id,len])=>{const start=t;t+=len;return {start,end:t,pose:shapes[id]||shapes[0]}})
}
function speechPose(events,ms){
  const out=[0,0,0]
  if(!events)return out
  let weight=0
  for(const {start,end,pose} of events){
    if(start>ms+95)break
    if(end<ms-85)continue
    const d=Math.max(start-ms,ms-end,0)
    const w=Math.pow(Math.max(0,1-d/95),2)
    weight+=w
    for(let i=0;i<3;i++)out[i]+=pose[i]*w
  }
  return out.map(x=>x/(weight||1))
}
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const profiles={
 a:{seam:[145,146.5,146,145,144,141,138,135,129],eyes:[[71,68,22,8,-.12],[154,54,22,8,-.23]],left:84,width:85},
 b:{seam:[139,142.5,142,141,139,135,131,127,120],eyes:[[73,73,24,13,-.09],[153,54,24,13,-.35]],left:88,width:80}
}
const W=242,H=221
function rig(img,k){
 const base=document.createElement('canvas')
 base.width=520;base.height=404
 const ctx=base.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,1039,210,520,404,0,0,520,404)
 const source=ctx.getImageData(156,90,W,H),src=source.data
 const frame=ctx.createImageData(W,H),dst=frame.data
 const {left,width,seam,eyes}=profiles[k]
 function sample(i,x,y){
   const ix=x|0,iy=y|0,p=4*(ix+iy*W),u=x-ix,v=y-iy
   for(let c=0;c<3;c++){
    const q=p+c
    dst[i+c]=(src[q]*(1-u)+src[q+4]*u)*(1-v)+(src[q+4*W]*(1-u)+src[q+4*W+4]*u)*v
   }
 }
 function render([jaw,round,teeth],blink,look){
  dst.set(src)
  for(const [cx,cy,rx,ry,slope] of eyes){
   for(let x=cx-rx-6;x<=cx+rx+6;x++){
    const u=(x-cx)/rx,amp=Math.sqrt(Math.max(0,1-u*u))
    const y0=cy+slope*(x-cx)+ry*.68*amp
    for(let y=cy-32;y<cy+24;y++){
     const i=4*(x+y*W),dy=y-y0
     const f=smooth((1.08-Math.abs(u))/.3)
     const lid=blink*f
     const down=ry*1.87*lid
     const offset=dy<0?down*smooth((dy+ry*2.9)/(ry*2.6)): -ry*.46*lid*smooth((ry-dy)/ry)
     sample(i,x+look*f*smooth(1-Math.abs(dy+ry*.65)/(ry*1.5)),y-offset)
     if(lid>.6 && Math.abs(dy)<1.7){
      const shade=1-.68*lid*(1-Math.abs(dy)/1.7)
      for(let c=0;c<3;c++)dst[i+c]*=shade
     }
    }
   }
  }
  if(jaw>.004||round>.01)for(let x=57;x<198;x++){
   const mid=left+width*.5
   const sx=x+(x-mid)*round*.095*smooth((66-Math.abs(x-mid))/34)
   const u=(sx-mid)/(width*.5)
   const a=clamp((u+1)/2)*8,j=Math.min(7,Math.floor(a))
   const line=seam[j]+(seam[j+1]-seam[j])*(a-j)
   const curve=Math.max(0,1-u*u)
   // Keep the corners and jawline stable. Narrow the opening from inside
   // the lips for rounded sounds instead of stretching the whole cheek.
   const widthScale=.90-.29*Math.max(0,round)
   const opening=Math.max(0,1-(u/widthScale)**2)
   const gap=jaw*13*Math.pow(opening,1.18)
   const top=line-gap*.29+round*.65*curve, bottom=top+gap
   for(let y=Math.floor(line-21);y<=line+39;y++){
    const i=4*(x+y*W)
    const lip=smooth((y-line+20)/14)*smooth((line+31-y)/17)
    const shift=y+.5<(top+bottom)/2?(top-line)*smooth((y-top+19)/15):
      (bottom-line)*smooth((line+38-y)/26)
    sample(i,x+(sx-x)*lip,y-shift)
    if(y+1>top&&y<bottom&&gap>.05){
     const alpha=clamp(Math.min(y+1,bottom)-Math.max(y,top))
     const v=(y+.5-top)/gap
     const tongue=smooth((v-.49)*2.6)*curve
     // Upper incisors are anchored to the face, taper towards the canines
     // and sit in the shadow of the lip. Keep the mouth dark on small sounds.
     const dx=Math.abs(x-mid+1), arch=dx/26
     const edge=dx<10.6?dx/10.6:1+(dx-10.6)/7.6
     const groove=Math.pow(Math.abs(Math.cos(Math.PI*edge)),12)
     const tip=line+1.8-(sx-mid)*.018-arch*arch*3.7-.96*groove
     const depth=y+.5-top
     const tooth=smooth((tip-y+.3)/1.3)*smooth(depth/1.6)*smooth((bottom-y-.3)/2)
        *smooth((1-arch)*2.6)*smooth(gap/5)*teeth
     const enamel=(1-.34*groove)*(.65+.35*smooth(depth/3))*(1-.34*arch*arch)
     dst[i]=dst[i]*(1-alpha)+alpha*((41+66*tongue)*(1-tooth)+202*tooth*enamel)
     dst[i+1]=dst[i+1]*(1-alpha)+alpha*((12+24*tongue)*(1-tooth)+180*tooth*enamel)
     dst[i+2]=dst[i+2]*(1-alpha)+alpha*((19+28*tongue)*(1-tooth)+166*tooth*enamel)
    }
   }
  }
  ctx.putImageData(frame,156,90)
  return base
 }
 return render
}
export function animate(canvas,images,state){
 const ctx=canvas.getContext('2d')
 const rigs={a:rig(images.a,'a'),b:rig(images.b,'b')}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let last=-100
 function paint(time){
  requestAnimationFrame(paint)
  if(time-last<15||document.hidden)return
  last=time
  const {model,events,ms,playing,paused,livePose}=state()
  const t=paused||reduced.matches?0:time/1000
  const cycle=t%8.2
  const blink=Math.max(0,1-Math.min(Math.abs(cycle-3.14),Math.abs(cycle-7.85))/.135)
  const pose=livePose||speechPose(playing?events:null,ms+24)
  const face=rigs[model](pose,smooth(blink),t?1.3*smooth((Math.sin(t*1.2)-.6)*3):0)
  ctx.setTransform(1,0,0,1,260+.55*Math.sin(t*.87),202+.45*Math.sin(t*1.26))
  ctx.rotate(.002*Math.sin(t*.92))
  ctx.drawImage(face,-265,-206,530,412)
 }
 requestAnimationFrame(paint)
}
