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
 const landscape=matchMedia('(min-width:500px) and (max-width:850px) and (max-height:740px)').matches
 const leftEdge=landscape ? Math.min(label.left,innerWidth/2) : bounds.left+10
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
let paused=reduced.matches, visible=true, timer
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
 if(paused)$('.float-stage').classList.remove('scanning')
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
 $('#cards').innerHTML=results.length?results.slice(0,limit).map(card).join(''):'<div class="empty">Таких скинов нет. Попробуйте изменить запрос.<button class="outline" data-action="reset">Сбросить фильтры</button></div>'
 $('#more').innerHTML=results.length>limit?'<button class="cta" data-action="more"><i></i><span>Показать ещё</span></button>':''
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
const floatStage=$('.float-stage')
function showFloat(index,animate=false){
 const p=clean[index]
 floatIndex=index
 const sequence=String(index+1).padStart(2,'0')
 const wear=p.float.toFixed(6)
 const notes=[
  `[CS2]\n[${p.weapon}]\n[${p.finish}]`,
  `SCAN_${sequence}\nFLOAT\n${wear}`,
  `FACTORY_NEW\n${p.stattrak?'STATTRAK':'STANDARD'}\n${p.rarity}`,
  `> ${p.weapon}\n> ${p.finish}\n> FN_${sequence}`
 ]
 floatStage.classList.toggle('scanning',animate&&!paused&&!reduced.matches)
 $('.float-fx').innerHTML=`<div class="static-noise"></div>
  ${notes.map(note=>`<span>${note}</span>`).join('')}`
 $('#float-view').innerHTML=`<button class="specimen" data-action="quick" data-id="${p.id}" aria-label="Рассмотреть ${p.name}">${photo(p)}</button>
 <div class="readout" aria-hidden="true"><div class="sweep"></div>${wear}</div>
 <h3>${p.name}</h3><p>Factory New · <span class="digits">${wear}</span> · <span>${peels(p.price)}</span></p>${buySlot(p)}`
 all('[data-float]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.float)===floatIndex))
}
$('#float-list').innerHTML=clean.map((p,i)=>`<button data-float="${i}" aria-label="${p.name} · ${p.float.toFixed(6)}">${photo(p)}${p.float.toFixed(6)}</button>`).join('')
showFloat(0)
// Run the first scan only when the specimen comes into view.
const firstScan=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return
 if(!paused&&!reduced.matches)floatStage.classList.add('scanning')
 firstScan.disconnect()
},{threshold:.35})
firstScan.observe($('.specimen'))
// Ten-unit letterforms, each centered in a single background tile.
const tileLetters={
 S:'M8.5 2h-1q0-1-1-1h-4q-1 0-1 1v1.5q0 1 1 1h4q2 0 2 2V8q0 2-2 2h-4q-2 0-2-2h1q0 1 1 1h4q1 0 1-1V6.5q0-1-1-1h-4q-2 0-2-2V2q0-2 2-2h4q2 0 2 2Z',
 T:'M1 0h7v1H5.5Q5 1 5 1.5V10H4V1.5Q4 1 3.5 1H1Z',
 E:'M1.5 0h6v1H3q-.5 0-.5.5v2q0 .5.5.5h3.5v1H3q-.5 0-.5.5v3q0 .5.5.5h4.5v1h-6Z',
 A:'M.5 10V3H1Q1.5 3 1.5 2.5V1H2Q2.5 1 2.5 .5V0H6.5V.5Q6.5 1 7 1H7.5V2.5Q7.5 3 8 3H8.5V10H7.5V6.5Q7.5 6 7 6H2Q1.5 6 1.5 6.5V10ZM2 5H7Q7.5 5 7.5 4.5V3.5Q7.5 3 7 3H6.5V1.5Q6.5 1 6 1H3Q2.5 1 2.5 1.5V3H2Q1.5 3 1.5 3.5V4.5Q1.5 5 2 5Z',
 M:'M0 10V0H1V1.5Q1 2 1.5 2H2V3.5Q2 4 2.5 4H3V5.5Q3 6 3.5 6H4V7.5Q4 8 4.5 8T5 7.5V6H5.5Q6 6 6 5.5V4H6.5Q7 4 7 3.5V2H7.5Q8 2 8 1.5V0H9V10H8V4.5Q8 4 7.5 4T7 4.5V6H6.5Q6 6 6 6.5V8H5.5Q5 8 5 8.5V9H4V8.5Q4 8 3.5 8H3V6.5Q3 6 2.5 6H2V4.5Q2 4 1.5 4T1 4.5V10Z',
 P:'M1 10V0h5q2 0 2 2v2q0 2-2 2H2.5Q2 6 2 6.5V10ZM2 5h4q1 0 1-1V2q0-1-1-1H2Z',
 L:'M1.5 0h1v8.5q0 .5.5.5h4.5v1h-6Z'
}
function tiledHeading(label,word){
 const letters=Array.from(word.toUpperCase(),letter=>
  `<svg viewBox="0 0 9 10" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${tileLetters[letter]}"/></svg>`
 ).join('')
 return `<h2 aria-label="${label} ${word}"><span>${label}</span><span class="tile-word">${letters}</span></h2>`
}
$('#steam').innerHTML=tiledHeading('Пополнить','Steam')+calculator(true)
$('#calculator').innerHTML=tiledHeading('Калькулятор','Peels')+calculator()

// Each edge enters separately, even when the answers make the FAQ taller.
const bandObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue
  entry.target.classList.add('in-view')
  bandObserver.unobserve(entry.target)
 }
})
function faqBand(selector,heights){
 const edge=$(selector)
 edge.innerHTML=heights.map(height=>`<i style="height:${height}%;--time:${330+height*4}ms"></i>`).join('')
 bandObserver.observe(edge)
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
 if(chosen!==undefined){game=chosen;filters();catalog();$('#games [aria-pressed=true]').focus({preventScroll:true});return}
 if(float!==undefined){
  if(Number(float)!==floatIndex)showFloat(Number(float),e.detail>0)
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
  all('#cards .art')[first]?.focus({preventScroll:true})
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
  notify(item(id).name+' в корзине',true)
  break
 }
 case 'remove':state.cart=state.cart.filter(n=>n!==id);save();sync(id);cart();break
 case 'account':account();break
 case 'deficit':balance(true);break
 case 'balance':balance(false);break
 }
})
