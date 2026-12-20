// One pass over the home page. New search results and dialog content stay instant.
;(()=>{
 if(!Element.prototype.animate || !window.IntersectionObserver)return
 const ease='cubic-bezier(.2,.8,.2,1)'
 const running=new Set()
 const pending=new WeakMap()
 const enabled=()=>!reduced.matches&&!paused&&!document.hidden

 function play(el,frames,duration,delay=0,easing=ease){
  const animation=el.animate(frames,{duration,delay,easing,fill:'backwards'})
  running.add(animation)
  animation.onfinish=animation.oncancel=()=>running.delete(animation)
  return animation
 }
 function lift(el,delay=0,distance=9,duration=350){
  play(el,[{opacity:.16,translate:`0 ${distance}px`},{opacity:1,translate:'0 0'}],duration,delay)
 }
 // A soft wipe leaves the original text, wrapping and accessible name intact.
 function sweep(el,delay=0){
  const mask='linear-gradient(100deg,black 38%,transparent 62%)'
  play(el,[
   {maskImage:mask,maskSize:'310% 100%',maskPosition:'100% 0',translate:'0 .13em'},
   {maskImage:mask,maskSize:'310% 100%',maskPosition:'0% 0',translate:'0 0'}
  ],620,delay,'cubic-bezier(.25,.52,.26,1)')
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const el=entry.target
   observer.unobserve(el)
   const effect=pending.get(el)
   pending.delete(el)
   if(enabled()&&!panel.open&&!el.matches(':focus-within'))effect()
  }
 },{rootMargin:'0px 0px 6px'})
 function once(selector,effect){
  all(selector).forEach((el,i)=>{
   pending.set(el,()=>effect(el,i))
   observer.observe(el)
  })
 }

 // A low-resolution mask dissolves along the skyline, without a second video.
 let veil
 function lightCity(){
  veil=document.createElement('canvas')
  veil.className='city-veil'
  $('.scene').append(veil)
  const ctx=veil.getContext('2d')
  const w=veil.width=Math.max(22,Math.ceil(innerWidth/31))
  const h=veil.height=Math.ceil(w*veil.clientHeight/veil.clientWidth)
  const start=performance.now()
  function paintMask(now){
   if(!veil)return
   const t=(now-start)/950
   if(t>=1||!enabled()||!visible){veil.remove();veil=null;return}
   ctx.clearRect(0,0,w,h)
   for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w)
    const distance=Math.hypot(x/w-.48,y/h-.66)
    const edge=distance*.62+((i*71.37)%1)*.23-t
    if(edge<-.18)continue
    ctx.globalAlpha=Math.min(.88,(edge+.18)*3)
    ctx.fillStyle=edge<-.09&&i%9===0?'#32795b':'#061217'
    ctx.fillRect(x,y,1,1)
   }
   requestAnimationFrame(paintMask)
  }
  paintMask(start)
 }

 function revealHome(animate){
  if(!animate||!enabled()||panel.open)return
  if($('.tabs').offsetWidth)all('.tabs a').forEach((el,i)=>{
   const label=document.createElement('span')
   label.className='typing'
   label.textContent=el.textContent
   label.style.setProperty('--letters',label.textContent.length)
   label.style.setProperty('--type-delay',i*60+'ms')
   const complete=()=>label.classList.remove('typing')
   label.addEventListener('animationend',complete,{once:true})
   label.addEventListener('animationcancel',complete,{once:true})
   el.replaceChildren(label)
  })
  const dock=$('.dock')
  lift(dock,0,matchMedia('(max-width:850px)').matches?-10:12,440)
  all('.dock .brand,.dock .links a,.dock .actions').forEach((el,i)=>lift(el,50+i*32,5,260))
  if((!location.hash||location.hash==='#home')&&scrollY<innerHeight){
   lightCity()
   sweep($('h1'))
   lift($('.intro p'),95,11,440)
   play($('.intro .cta i'),[{rotate:'-90deg',opacity:.2},{rotate:'0deg',opacity:1}],380,170)
   play($('.intro .cta span'),[{clipPath:'inset(0 99% 0 0)'},{clipPath:'inset(0)'}],340,225)
   all('.pin-label').forEach((el,i)=>play(el,[
    {clipPath:'inset(0 calc(100% - 22px) 0 0 round 6px)',opacity:0},
    {opacity:1,offset:.28},
    {clipPath:'inset(0 0px 0 0 round 6px)',opacity:1}
   ],350,220+i*68))
   all('.pin').forEach(el=>el.addEventListener('pointerenter',interrupt,{once:true}))
   lift($('#pause'),210,6)
  }
 }

 if(typeof splashReady==='undefined')revealHome(true)
 else splashReady.then(revealHome)

 once('#games,#catalog h2,#catalog .center p,.search,.toolbar,#more',el=>lift(el,0,6,285))
 once('#cards .card',(el,i)=>lift(el,i%2*26,7,260))
 once('.frame',el=>{
  el.querySelectorAll(':scope > i').forEach((cross,i)=>{
   const offset=(i%2?'-':'')+'26px '+(i>1?'-':'')+'16px'
   play(cross,[{translate:offset,rotate:'90deg',opacity:.25},{translate:'0 0',rotate:'0deg',opacity:1}],480)
  })
  sweep(el.querySelector('h2'))
  lift(el.querySelector('p'),80)
 })
 once('#float-view h3,#float-view p,#float-view .buy-slot',(el,i)=>lift(el,i*44))
 once('#float-list',el=>lift(el,0,10))

 // The large letters briefly cycle through two PixelPeel glyphs in the same cell.
 once('.finance h2>span:first-child,#faq h2,footer .brand',el=>sweep(el))
 once('.tile-word',word=>{
  const letters=Object.values(tileLetters)
  word.querySelectorAll('svg').forEach((svg,i)=>{
   const path=svg.firstElementChild
   const original=path.getAttribute('d')
   const animation=play(svg,[{opacity:.08,translate:'0 12%'},{opacity:1,translate:'0 0'}],350,i*55)
   const swap=(offset)=>path.setAttribute('d',letters[(i+offset)%letters.length])
   swap(3)
   const next=setTimeout(()=>swap(5),i*55+95)
   const end=setTimeout(()=>path.setAttribute('d',original),i*55+185)
   animation.addEventListener('cancel',()=>{
    clearTimeout(next)
    clearTimeout(end)
    path.setAttribute('d',original)
   })
  })
 })
 for(const id of ['steam','calculator']){
  once('#'+id+' .fund > :not(.error)',(el,i)=>lift(el,i*24,7,300))
 }
 once('#faq details',(el,i)=>lift(el,i*32,10,360))
 once('.back-top,#footer-pause',el=>lift(el,80))
 once('.footer-pixels',el=>play(el,[{opacity:.15},{opacity:1}],590))

 // Immediate access wins when a visitor interacts mid-entrance.
 function interrupt(event){
  for(const animation of running){
   const node=animation.effect.target
   if(node.contains(event.target)||event.target.contains(node))animation.cancel()
  }
 }
 document.addEventListener('focusin',interrupt)
 document.addEventListener('pointerdown',interrupt)
 function finish(){
  if(enabled())return
  for(const animation of running)animation.cancel()
  veil?.remove()
  veil=null
 }
 document.addEventListener('visibilitychange',finish)
 reduced.addEventListener('change',finish)
 all('#pause,#footer-pause').forEach(button=>button.addEventListener('click',finish))
})()
