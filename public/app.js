all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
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
function positionPeek(pin){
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
   const score=clipped*100+obstacles.filter(overlaps).length*50+covered.length*2+Math.abs(start-x)/width
   options.push({score,above,end,shift:x-start,covered})
  }
 }
 const best=options.sort((a,b)=>a.score-b.score)[0]
 peek.style.setProperty('--offset',best.shift+'px')
 pin.classList.toggle('above',best.above)
 pin.classList.toggle('align-end',best.end)
 best.covered.forEach(n=>n.other.classList.add('covered'))
}
let activePin
function closePin(){
 if(!activePin)return
 activePin.classList.remove('shown')
 all('.pin.covered').forEach(other=>other.classList.remove('covered'))
 activePin=null
}
function revealPin(pin){
 if(pin===activePin||panel.open)return
 closePin()
 positionPeek(pin)
 pin.classList.add('shown')
 activePin=pin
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
  if(touch&&activePin!==pin){
   e.stopPropagation()
   revealPin(pin)
  }else closePin()
 })
}
document.addEventListener('pointerdown',e=>{if(!activePin?.contains(e.target))closePin()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePin()})
addEventListener('resize',closePin)
addEventListener('scroll',closePin,{passive:true})

const video=$('video'), canvas=$('#pixels'), ctx=canvas.getContext('2d')
const floatStage=$('.float-stage')
let paused=reduced.matches, visible=true, timer, decodeTimer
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
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playScene()}).observe($('#home'))
paint()
playScene()

let section
const anchors=all('.tabs a')
function activeSection(){
 const key=anchors.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.35).at(-1)?.hash.slice(1)||'home'
 if(section===key)return
 section=key
 all('.tabs a,.links a').forEach(a=>a.classList.toggle('active',a.hash==='#'+key))
}
addEventListener('scroll',activeSection,{passive:true})
activeSection()
$('#balance').textContent='0 Peels'

const listOrder=[
 'rust-popstar-nailgun','tf2-warhawk-grenade-launcher','rust-pumpkin-hammer',29,
 20,'tf2-pyro-shark','rust-paititi-bone-knife','rust-abyss-sap',
 'tf2-bread-bite','rust-rainbow-pony-thompson','rust-demonic-deer-skull','tf2-shooting-star',
 55,32,60,38,23,26,42,8
].map(item)
const inventory=[...listOrder,...products.filter(p=>!listOrder.includes(p))]
let game='',limit=8
const games=['','CS2','Rust','TF2']
function filters(){
 $('#games').innerHTML=games.map(g=>`<button data-game="${g}" aria-pressed="${game===g}">${g||'Все игры'}</button>`).join('')
 const types=[...new Set(products.filter(p=>!game||game===p.game).map(p=>p.category))]
 $('#filter-options').innerHTML=`
 <label>Категория<select id="type"><option value="">Все категории</option>${types.map(t=>'<option>'+t+'</option>').join('')}</select></label>
 <label>От, Peels<input inputmode="decimal" placeholder="0" id="min"></label>
 <label>До, Peels<input inputmode="decimal" placeholder="Любая цена" id="max"></label>
 <label>Состояние<select id="wear"><option value="">Любое</option>${[...new Set(products.map(p=>p.condition).filter(Boolean))].map(c=>'<option>'+c+'</option>').join('')}</select></label>
 <button class="outline" data-action="reset">Сбросить</button>`
 $('#wear').parentNode.hidden=game!==''&&game!=='CS2'
}
function catalog(reset=true){
 if(reset)limit=8
 const q=$('#query').value.trim().toLowerCase(),type=$('#type').value,wear=$('#wear').value
 const results=inventory.filter(p=>(!game||p.game===game)&&(!type||type===p.category)&&(!wear||wear===p.condition)
 &&p.name.toLowerCase().includes(q)&&p.price>=minor($('#min').value)&&(!$('#max').value||p.price<=minor($('#max').value)))
 const sort=$('#sort').value
 if(sort==='float')results.sort((a,b)=>(a.float||2)-(b.float||2))
 else if(sort)results.sort((a,b)=>sort==='up'?a.price-b.price:b.price-a.price)
 $('#found').textContent='Найдено · '+results.length
 const grid=$('#cards')
 if(reset)grid.replaceChildren()
 const first=grid.childElementCount
 grid.insertAdjacentHTML('beforeend',results.length?results.slice(first,limit).map(card).join(''):'<div class="empty">Таких скинов нет. Попробуйте изменить запрос.<button class="outline" data-action="reset">Сбросить фильтры</button></div>')
 $('#more').innerHTML=results.length>limit?'<button class="cta" data-action="more"><i></i><span>Показать ещё</span></button>':''
 grid.dispatchEvent(new CustomEvent('catalogrender',{detail:{first}}))
}
$('#filters').onclick=e=>{
 const pane=$('#filter-options')
 pane.hidden=!pane.hidden
 e.currentTarget.setAttribute('aria-expanded',!pane.hidden)
}
$('#catalog').oninput=()=>catalog()
filters()
catalog()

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
sync()
function menu(){
 show('Меню',`<nav>${$('.links').innerHTML}<button data-action="favorites">Избранное</button><button data-action="account">Личный кабинет</button><button data-action="balance">Пополнить баланс · ${peels(state.balance)}</button><button data-action="cart">Корзина · ${state.cart.length}</button></nav>`,'menu')
}
function route(){
 const id=location.hash.split('/')[1]
 if(location.hash==='#cart')cart()
 else if(location.hash.startsWith('#skin/')&&item(id))quick(item(id),true)
 else if(panel.open)panel.close()
}
function clearRoute(){
 if(location.hash==='#cart'||location.hash.startsWith('#skin/'))history.replaceState(null,'',location.pathname+location.search)
}
panel.addEventListener('close',()=>{if(!panel.open){clearRoute();panel.innerHTML=''}})
panel.addEventListener('click',e=>{
 if(e.target===panel){
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
 }
})
addEventListener('hashchange',route)
route()
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button')
 if(!el||e.ctrlKey||e.metaKey||e.shiftKey)return
 const {action,id,sum,game:chosen,float}=el.dataset
 const slot=el.closest('.buy-slot')
 if(sum){el.form.elements.amount.value=fmt(sum*100);calculate(el.form);return}
 if(chosen!==undefined){
  game=chosen;filters();catalog()
  if(e.detail===0)$('#games [aria-pressed=true]').focus({preventScroll:true})
  return
 }
 if(float!==undefined){
  if(Number(float)!==floatIndex)showFloat(Number(float),true)
  return
 }
 if(!action){
  if(el.matches('a[href^="#"]')&&panel.open)panel.close()
  return
 }
 e.preventDefault()
 if(action!=='dismiss')$('.toast')?.remove()
 switch(action){
 case 'menu':menu();break
 case 'close':panel.close();break
 case 'dismiss':el.parentNode.remove();break
 case 'reset':game='';$('#query').value='';$('#sort').value='';filters();catalog();$('#query').focus();break
 case 'more':{
  const first=limit
  limit+=12;catalog(false)
  if(e.detail===0)all('#cards .art')[first]?.focus()
  break
 }
 case 'zoom':el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')!=='true');break
 case 'quick':quick(item(id));break
 case 'product':history.pushState(null,'','#skin/'+id);quick(item(id),true);break
 case 'favorite':{
  const i=state.favorites.indexOf(id)
  if(i<0)state.favorites.push(id)
  else state.favorites.splice(i,1)
  save();sync(id)
  if(panel.classList.contains('favorites')&&panel.open)favorites()
  break
 }
 case 'favorites':favorites();break
 case 'cart':cart();break
 case 'add':{
  if(state.cart.includes(id)){cart();break}
  state.cart.push(id)
  save();sync(id)
  if(e.detail===0)slot?.querySelector('.buy')?.focus({preventScroll:true})
  notify('В корзине · '+item(id).name,true)
  break
 }
 case 'remove':{
  const position=$('#panel .content').scrollTop
  const index=state.cart.indexOf(id)
  state.cart=state.cart.filter(n=>n!==id)
  save();sync(id);cart()
  $('#panel .content').scrollTop=position
  if(e.detail===0){
   const buttons=all('#panel .line button')
   ;(buttons[index]||buttons.at(-1)||$('#panel .empty a'))?.focus()
  }
  break
 }
 case 'account':account();break
 case 'deficit':balance(true);break
 case 'balance':balance(false);break
 }
})
