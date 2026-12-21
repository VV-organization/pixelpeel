// Section entrances belong to the home page, never to dialog content.
;(()=>{
 if(!Element.prototype.animate || !window.IntersectionObserver)return
 const ease='cubic-bezier(.2,.8,.2,1)'
 const running=new Set()
 const pending=new WeakMap()
 const played=new WeakMap()
 const dock=$('.dock'), tabs=$('.tabs'), mobileMenu=$('.mobile-menu')
 const enabled=()=>!reduced.matches&&!paused&&!document.hidden

 function play(el,frames,duration,delay=0,easing=ease){
  const animation=el.animate(frames,{duration,delay,easing,fill:'backwards'})
  running.add(animation)
  animation.onfinish=animation.oncancel=()=>running.delete(animation)
  return animation
 }
 function lift(el,delay=0,distance=18,duration=480){
  play(el,[{opacity:.16,translate:`0 ${distance}px`},{opacity:1,translate:'0 0'}],duration,delay)
 }
 // A soft wipe leaves the original text, wrapping and accessible name intact.
 function sweep(el,delay=0){
  const mask='linear-gradient(100deg,black 38%,transparent 62%)'
  play(el,[
   {maskImage:mask,maskSize:'310% 100%',maskPosition:'100% 0',translate:'0 .24em',opacity:.18},
   {maskImage:mask,maskSize:'310% 100%',maskPosition:'0% 0',translate:'0 0',opacity:1}
  ],720,delay,'cubic-bezier(.32,.35,.22,1)')
 }
 // An edge crossing isn't a view. Keep the first reveal for the part of the
 // page the visitor reaches, including after a fast jump through several sections.
 const inView=new Set()
 let opening=typeof splashReady!=='undefined'
 let frame,settle,destination,lastY=scrollY,lastTime=performance.now()
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&pending.has(target))inView.add(target)
   else inView.delete(target)
  }
  schedule()
 })
 // Once a row is well outside the viewport it can enter again, even
 // when another part of the same long catalog is still visible.
 const away=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting||!played.has(target))continue
   const {run,fraction}=played.get(target)
   away.unobserve(target)
   played.delete(target)
   if(!target.isConnected)continue
   if(target.matches('.specimen'))stopScan()
   arm(target,run,fraction)
  }
 },{rootMargin:'160px 0px'})
 function remember(el,effect){
  played.set(el,effect)
  away.observe(el)
 }
 function arm(el,run,fraction,alreadyVisible=false){
  if(alreadyVisible)return remember(el,{run,fraction})
  pending.set(el,{run,fraction})
  el.classList.add('awaiting-entry')
  observer.observe(el)
 }
 function entrance(selector,effect,fraction=.8,alreadyVisible=false){
  all(selector).forEach((el,i)=>arm(el,()=>effect?.(el,i),fraction,alreadyVisible))
 }
 function reveal(el,animate){
  const effect=pending.get(el)
  if(!effect)return
  observer.unobserve(el)
  pending.delete(el)
  inView.delete(el)
  el.classList.remove('awaiting-entry')
  if(!el.isConnected)return
  remember(el,effect)
  if(animate&&!el.matches(':focus-within'))effect.run()
 }
 function schedule(){
  if(!opening&&!frame&&(inView.size||destination))frame=requestAnimationFrame(check)
 }
 function check(now){
  frame=0
  if(document.hidden||panel.open)return
  const speed=Math.abs(scrollY-lastY)/Math.max(1,now-lastTime)
  lastTime=now
  lastY=scrollY
  clearTimeout(settle)
  settle=setTimeout(()=>{
   destination=null
   showVisible(true)
  },150)
  if(speed<innerHeight/320)showVisible(false)
 }
 function showVisible(resting){
  if(document.hidden||panel.open)return
  const mobile=mobileMenu.offsetWidth
  const top=mobile?dock.offsetTop+dock.offsetHeight+8:tabs.offsetHeight+4
  const bottom=mobile?innerHeight-16:dock.offsetTop-8
  const ready=[]
  for(const el of inView){
   if(!el.isConnected){reveal(el,false);continue}
   if(destination&&!destination.contains(el))continue
   const rect=el.getBoundingClientRect()
   const visible=Math.min(bottom,rect.bottom)-Math.max(top,rect.top)
   const target=Math.min(rect.height*pending.get(el).fraction,(bottom-top)*.6)
   if(visible>0 && visible>=target)ready.push(el)
   else if(resting && rect.height>0 && rect.top>=top && rect.bottom<=innerHeight)ready.push(el)
  }
  for(const el of ready)reveal(el,enabled())
 }
 // A smooth anchor jump slows down over the previous section. Reserve that
 // section's animation for later unless it is still visible when scrolling stops.
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(!link||event.metaKey||event.ctrlKey||event.shiftKey)return
  const target=document.getElementById(link.hash.slice(1))
  if(target?.matches('main section,footer')){
   destination=target
   schedule()
  }
 },true)
 addEventListener('scroll',schedule,{passive:true})
 addEventListener('resize',schedule)
 panel.addEventListener('close',schedule)
 document.addEventListener('visibilitychange',schedule)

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
  if(tabs.offsetWidth)all('.tabs a').forEach((el,i)=>{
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
  lift(dock,0,mobileMenu.offsetWidth?-10:12,440)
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

 if(opening)splashReady.then(animate=>{
  opening=false
  revealHome(animate)
  schedule()
 })
 else revealHome(true)

 function enterCard(el,i){
  const columns=getComputedStyle(el.parentElement).gridTemplateColumns.split(' ').length
  const delay=i%columns*56
  lift(el,delay,24,480)
  play(el.querySelector('.art img'),[
   {opacity:.12,scale:'.9',translate:'0 8%'},
   {opacity:1,scale:'1',translate:'0 0'}
  ],490,delay+70)
 }
 function enterMore(el){lift(el,30)}
 entrance('#games',el=>el.querySelectorAll('button').forEach((button,i)=>lift(button,i*64)))
 entrance('#catalog .center p,.search,.toolbar',el=>lift(el,30))
 entrance('#more .cta',enterMore)
 entrance('#cards .card',enterCard,.34)
 $('#cards').addEventListener('catalogrender',({target,detail:{first}})=>{
  // Filtering is immediate for rows already on screen. Newly appended rows
  // and rows still below the fold get the same entrance as the first eight.
  const bottom=mobileMenu.offsetWidth?innerHeight:dock.offsetTop
  const cards=[...target.querySelectorAll('.card')]
  cards.slice(first).forEach((el,n)=>{
   const visible=!first&&el.getBoundingClientRect().top<bottom
   arm(el,()=>enterCard(el,n+first),.34,visible)
  })
  const more=$('#more .cta')
  if(more)arm(more,()=>enterMore(more),.8)
 })
 entrance('.frame > i',(cross,i)=>{
  const offset=(i%2?'-':'')+'26px '+(i>1?'-':'')+'16px'
  play(cross,[{translate:offset,rotate:'90deg',opacity:.25},{translate:'0 0',rotate:'0deg',opacity:1}],480)
 })
 entrance('.frame > p',el=>lift(el,60))
 function prepareFloat(selected){
  entrance('.specimen',scanFloat,.62,selected)
  entrance('#float-view h3,#float-view p,#float-view .buy-slot',(el,i)=>lift(el,i*44),.8,selected)
 }
 prepareFloat(false)
 floatStage.addEventListener('floatrender',()=>prepareFloat(true))
 entrance('#float-list',el=>{
  const step=el.children[1].offsetLeft-el.children[0].offsetLeft
  const count=Math.ceil(el.clientWidth/step)
  const first=Math.floor(el.scrollLeft/step)
  Array.from(el.children).slice(first,first+count+1).forEach((button,i)=>lift(button,40*i,15,400))
 },.65)

 // The large letters briefly cycle through two PixelPeel glyphs in the same cell.
 entrance('#catalog h2,.frame h2,.finance h2>span:first-child,#faq h2,footer .brand',el=>sweep(el))
 entrance('.tile-word',word=>{
  const letters='STEAMPL'
  word.querySelectorAll('[data-letter]').forEach((cell,i)=>{
   const restore=()=>cell.textContent=cell.dataset.letter
   const animation=play(cell,[{opacity:.08,translate:'0 12%'},{opacity:1,translate:'0 0'}],350,i*55)
   const swap=offset=>cell.textContent=letters[(i+offset)%letters.length]
   swap(3)
   const next=setTimeout(()=>swap(5),i*55+95)
   const end=setTimeout(restore,i*55+185)
   animation.addEventListener('cancel',()=>{
    clearTimeout(next)
    clearTimeout(end)
    restore()
   })
  })
 })
 for(const id of ['steam','calculator']){
  entrance('#'+id+' .fund > :not(.error)',(el,i)=>lift(el,i*36,16,460))
 }
 // The top follows the viewport, the bottom follows the footer. Independent
 // distances keep both edges in sync when an answer changes the FAQ height.
 const faq=$('#faq'), upper=$('.faq-top'), lower=$('.faq-bottom')
 let faqFrame,faqVisible=false
 function trackBands(){
  faqFrame=0
  if(!faqVisible||!enabled())return
  const {top,bottom}=faq.getBoundingClientRect()
  const height=innerHeight
  const offset=tabs.offsetHeight-top
  const pin=Math.max(0,offset)
  upper.style.setProperty('--pin',pin+'px')
  upper.style.setProperty('--fade',Math.max(0,1-pin/(height*.36)))
  upper.style.setProperty('--travel',Math.max(-1,Math.min(.16,.12+offset/height*1.9)))
  lower.style.setProperty('--travel',Math.max(-1,Math.min(.78,(.92-bottom/height)*3.6)))
 }
 function scheduleBands(){
  if(faqVisible&&enabled()&&!faqFrame)faqFrame=requestAnimationFrame(trackBands)
 }
 new IntersectionObserver(([entry])=>{
  faqVisible=entry.isIntersecting
  scheduleBands()
 }).observe(faq)
 new ResizeObserver(scheduleBands).observe(faq)
 addEventListener('scroll',scheduleBands,{passive:true})
 addEventListener('resize',scheduleBands)
 document.addEventListener('visibilitychange',scheduleBands)
 reduced.addEventListener('change',scheduleBands)
 all('#pause,#footer-pause').forEach(button=>button.addEventListener('click',scheduleBands))
 entrance('#faq details',(el,i)=>lift(el,i*48))
 entrance('.back-top,#footer-pause',el=>lift(el,80))
 entrance('.footer-pixels',el=>play(el,[{opacity:.15},{opacity:1}],590),.4)

 // Immediate access wins when a visitor interacts mid-entrance.
 function interrupt(event){
  reveal(event.target.closest('.awaiting-entry'),false)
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
