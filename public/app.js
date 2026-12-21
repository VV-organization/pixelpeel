const pins = [
 ['rust-demonic-deer-skull',6,57,7,39],
 ['rust-popstar-nailgun',34,42,42,28],
 ['tf2-shooting-star',70,34,34,57],
 ['rust-pumpkin-hammer',72,51],
 ['tf2-bread-bite',19,76],
 ['rust-abyss-sap',57,67]
]
const targets=$('#targets')
targets.innerHTML=pins.map(([id,x,y,mx,my],i)=>{
 const p=item(id)
 return `<button class="pin" data-action="quick" data-id="${id}" aria-haspopup="dialog"
  aria-label="${p.name}, ${p.game}, ${p.category}, ${peels(p.price)}"
  style="--x:${x}%;--y:${y}%;--mx:${mx}%;--my:${my}%;--delay:${i*.11+.18}s">
  <span class="pin-label">${p.name}</span>
  <span class="peek" aria-hidden="true">
   <span class="peek-top"><span>${p.game}</span><span>${p.category}</span></span>
   <span class="peek-art"><img src="skins/${id}.webp" alt=""></span>
   <span class="peek-bottom"><span>${peels(p.price)}</span><span>Открыть ${icon('arrow',15)}</span></span>
  </span>
 </button>`
}).join('')

// Try both sides of the marker and prefer a clear patch of the skyline.
function positionPeek(pin,automatic){
 const label=pin.querySelector('.pin-label').getBoundingClientRect()
 const bounds=targets.getBoundingClientRect()
 const peek=pin.querySelector('.peek')
 const width=peek.offsetWidth, height=peek.offsetHeight
 const obstacles=all('h1,.intro,.dock,#pause').map(el=>el.getBoundingClientRect())
 const landscape=$('.mobile-menu').offsetWidth&&innerWidth>=500&&innerHeight<=740
 const leftEdge=landscape ? Math.min(label.left,innerWidth/2,bounds.right-width-10) : bounds.left+10
 const neighbors=all('.pin').filter(other=>other!==pin&&other.offsetWidth)
  .map(other=>({other,box:other.querySelector('.pin-label').getBoundingClientRect()}))
 const options=[]
 for(const above of [false,true]){
  const y=above?label.top-height+1:label.bottom-1
  for(const end of [false,true]){
   const start=end?label.right-width:label.left
   const x=Math.max(leftEdge,Math.min(start,bounds.right-width-10))
   const overlaps=b=>x<b.right+4&&x+width>b.left-4&&y<b.bottom+4&&y+height>b.top-4
   const covered=neighbors.filter(n=>overlaps(n.box))
   const clipped=Math.max(0,Math.max(30,bounds.top)-y)+Math.max(0,y+height-Math.min(innerHeight,bounds.bottom))
   const blocked=obstacles.filter(overlaps).length
   if(automatic&&(clipped||blocked))continue
   const score=clipped*100+blocked*50+covered.length*2+Math.abs(start-x)/width
   options.push({score,above,end,shift:x-start,covered})
  }
 }
 const best=options.sort((a,b)=>a.score-b.score)[0]
 if(!best)return false
 peek.style.setProperty('--offset',best.shift+'px')
 pin.classList.toggle('above',best.above)
 pin.classList.toggle('align-end',best.end)
 best.covered.forEach(n=>n.other.classList.add('covered'))
 return true
}
let activePin,lastPreview,previewTimer,cityInView=false,cityReady=false
function canPreview(){
 return cityReady&&cityInView&&!paused&&!reduced.matches&&!document.hidden&&!panel.open
}
function schedulePreview(){
 clearTimeout(previewTimer)
 if(activePin||!canPreview())return
 previewTimer=setTimeout(()=>{
  if(activePin||!canPreview())return
  const choices=all('.pin').filter(pin=>pin.offsetWidth&&pin!==lastPreview)
  // Try eligible markers in random order, without moving the user's focus.
  while(choices.length){
   const [pin]=choices.splice(Math.floor(Math.random()*choices.length),1)
   if(revealPin(pin,true)){
    lastPreview=pin
    previewTimer=setTimeout(closePin,2400+Math.random()*900)
    return
   }
  }
  // A narrow viewport may only have room for one preview.
  lastPreview=null
  schedulePreview()
 },1800+Math.random()*1300)
}
function closePin(){
 if(!activePin)return
 activePin.classList.remove('shown','previewing')
 all('.pin.covered').forEach(other=>other.classList.remove('covered'))
 activePin=null
 schedulePreview()
}
function revealPin(pin,automatic=false){
 if(panel.open)return
 if(pin===activePin){
  // Take over an idle preview without replaying the scan or moving the card.
  clearTimeout(previewTimer)
  pin.classList.remove('previewing')
  return
 }
 closePin()
 if(!positionPeek(pin,automatic))return false
 clearTimeout(previewTimer)
 pin.classList.toggle('previewing',automatic)
 pin.classList.add('shown')
 activePin=pin
 return true
}
for(const pin of all('.pin')){
 pin.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse')revealPin(pin)
 })
 pin.addEventListener('pointerleave',e=>{
  if(e.pointerType==='mouse'&&activePin===pin)closePin()
 })
 pin.addEventListener('focus',()=>{
  if(pin.matches(':focus-visible'))revealPin(pin)
 })
 pin.addEventListener('blur',()=>{if(activePin===pin)closePin()})
 pin.addEventListener('click',e=>{
  // On touchscreens the first tap previews the skin. The second opens its details.
  const touch=e.pointerType==='touch'||e.pointerType==='pen'||(!e.pointerType&&e.detail>0&&matchMedia('(hover: none)').matches)
  if(touch&&(activePin!==pin||pin.classList.contains('previewing')&&!e.target.closest('.peek'))){
   e.stopPropagation()
   revealPin(pin)
  }else closePin()
 })
}
document.addEventListener('pointerdown',e=>{
 if(activePin?.contains(e.target))clearTimeout(previewTimer)
 else closePin()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePin()})
addEventListener('resize',closePin)
addEventListener('scroll',closePin,{passive:true})

const video=$('video'), canvas=$('#pixels'), ctx=canvas.getContext('2d')
const floatStage=$('.float-stage')
let paused=reduced.matches, visible=true, timer, decodeTimer
function syncPreviews(){
 if(activePin?.classList.contains('previewing')&&!canPreview())closePin()
 else if(!activePin)schedulePreview()
}
splashReady.then(()=>{
 cityReady=true
 syncPreviews()
})
panel.addEventListener('focusin',syncPreviews)
panel.addEventListener('close',syncPreviews)
function paint(){
 const w=canvas.width=Math.ceil(canvas.clientWidth/19), h=canvas.height=Math.ceil(canvas.clientHeight/19)
 const t=video.currentTime
 for(let i=0;i<470;i++){
  const x=(i*71.379%100)*.01*w|0, y=h*(.32+.57*(i*21.969%100)*.01)|0
  const light=Math.sin(i*4.4+t*(1+i%4))
  if(light>0 && y>h*.34){
   ctx.fillStyle=i%16?'rgba(130,200,163,'+light*.35+')':'rgba(255,74,16,'+light*.45+')'
   ctx.fillRect(x,y,i%7?1:2,1)
  }
 }
}
function playScene(){
 clearInterval(timer)
 syncPreviews()
 if(!paused&&visible&&!document.hidden){
  video.play().catch(()=>{})
  timer=setInterval(paint,130)
 }else video.pause()
 for(const button of all('#pause,#footer-pause')){
  button.innerHTML=icon(paused?'play':'pause')
  button.setAttribute('aria-label',paused?'Включить анимацию':'Остановить анимацию')
 }
 footerMotion(!paused&&!document.hidden)
 document.body.classList.toggle('paused',paused)
 if(paused||document.hidden)stopScan()
}
$('#pause').onclick=$('#footer-pause').onclick=()=>{paused=!paused;playScene()}
reduced.onchange=()=>{paused=reduced.matches;playScene()}
document.addEventListener('visibilitychange',playScene)
new IntersectionObserver(([entry])=>{
 cityInView=entry.intersectionRatio>=.85
 if(visible!==entry.isIntersecting){
  visible=entry.isIntersecting
  playScene()
 }else syncPreviews()
},{threshold:[0,.85]}).observe($('#home'))
paint()
playScene()

let section
const sectionHash=link=>link.hash||'#catalog'
const anchors=all('.tabs a').map(sectionHash)
function activeSection(){
 const key=anchors.filter(hash=>$(hash).getBoundingClientRect().top<innerHeight*.35).at(-1)||'#home'
 if(section===key)return
 section=key
 all('.tabs a,.links a').forEach(a=>a.classList.toggle('active',sectionHash(a)===key))
}
addEventListener('scroll',activeSection,{passive:true})
activeSection()
let floatIndex=0
const clean=inventory.filter(p=>p.condition==='Прямо с завода'&&p.float>0).sort((a,b)=>a.float-b.float)
function stopScan(){
 clearInterval(decodeTimer)
 floatStage.classList.remove('scanning')
 $('.specimen .outgoing')?.remove()
 const code=$('.readout code')
 if(code)code.textContent=$('#float-view .digits').textContent
}
function scanFloat(){
 if(paused||reduced.matches||document.hidden)return
 floatStage.classList.add('scanning')
 // Only the decorative readout decodes. The actual wear and price stay readable.
 const code=$('.readout code'), wear=$('#float-view .digits').textContent
 const glyphs='X7+0?F#3/9<>'
 let step=0
 clearInterval(decodeTimer)
 function decode(){
  code.textContent=Array.from(wear,(digit,i)=>i<step-2?digit:glyphs[(i*7+step*5)%glyphs.length]).join('')
  if(++step>wear.length+2)clearInterval(decodeTimer)
 }
 decode()
 decodeTimer=setInterval(decode,58)
}
function showFloat(index,animate=false){
 const p=clean[index]
 const previous=$('.specimen img')
 stopScan()
 floatIndex=index
 const sequence=String(index+1).padStart(2,'0')
 const wear=p.float.toFixed(6)
 const notes=[
  `[CS2]\n[${p.weapon}]\n[${p.finish}]`,
  `SCAN_${sequence}\nFLOAT\n${wear}`,
  `FACTORY_NEW\n${p.stattrak?'STATTRAK':'STANDARD'}\n${p.rarity}`,
  `> ${p.weapon}\n> ${p.finish}\n> FN_${sequence}`
 ]
 $('.float-fx').innerHTML=`<div class="static-noise"></div>
  ${notes.map(note=>`<span>${note}</span>`).join('')}`
 $('#float-view').innerHTML=`<button class="specimen" data-action="quick" data-id="${p.id}" aria-label="Рассмотреть ${p.name}">${photo(p)}</button>
 <div class="readout" aria-hidden="true"><div class="sweep"></div><code>${wear}</code></div>
 <h3>${p.name}</h3><p>Factory New · <span class="digits">${wear}</span> · <span>${peels(p.price)}</span></p>${buySlot(p)}`
 all('[data-float]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.float)===floatIndex))
 floatStage.dispatchEvent(new Event('floatrender'))
 if(animate&&!paused&&!reduced.matches&&!document.hidden){
  if(previous){
   previous.alt=''
   previous.className='outgoing'
   previous.addEventListener('animationend',()=>previous.remove(),{once:true})
   $('.specimen').append(previous)
  }
  scanFloat()
 }
}
$('#float-list').innerHTML=clean.map((p,i)=>`<button data-float="${i}" aria-label="${p.name} · ${p.float.toFixed(6)}">${photo(p)}${p.float.toFixed(6)}</button>`).join('')
showFloat(0)
$('#float-list').addEventListener('click',event=>{
 const button=event.target.closest('[data-float]')
 if(button&&Number(button.dataset.float)!==floatIndex)showFloat(Number(button.dataset.float),true)
})
function tiledHeading(label,word){
 const letters=Array.from(word.toUpperCase(),letter=>`<span data-letter="${letter}">${letter}</span>`).join('')
 return `<h2 aria-label="${label} ${word}"><span>${label}</span><span class="tile-word" aria-hidden="true">${letters}</span></h2>`
}
$('#steam').innerHTML=tiledHeading('Пополнить','Steam')+calculator(true)
$('#calculator').innerHTML=tiledHeading('Калькулятор','Peels')+calculator()

function faqBand(selector,heights){
 const edge=$(selector)
 edge.innerHTML=heights.map(height=>`<i style="--peak:${height/100}"></i>`).join('')
}
faqBand('.faq-top',[0,98,0,5,0,0,34,0,39,99,61,0,0,100,38,99,39,86,0,0,0,93,0,4])
faqBand('.faq-bottom',[19,68,76,49,13,41,46,34,61,34,82,57,100,95,100,21,46,24,80,85,63,100,29,54])
