// The city poster and type are enough for the first frame. Never wait for video or the inventory.
const splashReady = new Promise(resolve=>{
 const cover=document.getElementById('splash')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(cover.hidden||motion.matches||document.hidden){
  cover.remove()
  resolve(true)
  return
 }
 const elapsed=()=>performance.now()-Number(cover.dataset.start)
 const events=['pointerdown','keydown','wheel','visibilitychange','focusin']
 function finish(animate){
  clearTimeout(deadline)
  for(const event of events)document.removeEventListener(event,skip,true)
  motion.removeEventListener('change',skip)
  if(animate){
   cover.classList.add('leaving')
   setTimeout(()=>cover.remove(),250)
  }else cover.remove()
  resolve(animate)
 }
 function skip(){finish(false)}
 const deadline=setTimeout(skip,Math.max(0,2400-elapsed()))
 for(const event of events)document.addEventListener(event,skip,{capture:true,passive:true})
 motion.addEventListener('change',skip)

 const poster=new Image()
 poster.src='city.jpg'
 Promise.allSettled([
  new Promise(done=>document.addEventListener('DOMContentLoaded',done,{once:true})),
  new Promise(done=>setTimeout(done,Math.max(0,720-elapsed()))),
  poster.decode(),
  document.fonts.load('700 40px "Pixeloid Sans"','PixelPeel'),
  document.fonts.load('400 48px "Pixeloid Sans"','Магазин')
 ]).then(()=>{
  if(cover.isConnected)finish(true)
 })
})
