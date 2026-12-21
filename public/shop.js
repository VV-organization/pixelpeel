// Both the home selection and the full catalog use the same navigation and filters.
const fullCatalog=document.body.classList.contains('catalog-page')
const homeUrl=fullCatalog?'index.html':''
$('main').insertAdjacentHTML('beforebegin',`
<nav class="tabs" aria-label="Разделы страницы">
<a href="${homeUrl}#home">Index.page</a><a href="catalog.html">Catalog.section</a><a href="${homeUrl}#float">Float.section</a><a href="${homeUrl}#steam">Steam.section</a><a href="${homeUrl}#calculator">Peels.section</a><a href="${homeUrl}#faq">FAQ.section</a>
</nav>
<nav class="dock" aria-label="Меню">
<a class="brand" href="${homeUrl}#home"><img src="mark.svg" alt="" width="26" height="26">PixelPeel</a>
<div class="links">
<a href="catalog.html">Каталог</a><a href="${homeUrl}#float">Скин по Float</a><a href="${homeUrl}#steam">Steam</a><a href="${homeUrl}#calculator">Калькулятор</a><a href="${homeUrl}#faq">FAQ</a>
</div>
<div class="actions">
<button data-action="favorites" aria-label="Избранное" data-icon="heart"></button>
<button data-action="account" aria-label="Личный кабинет" data-icon="user"></button>
<button data-action="balance" class="money" aria-label="Пополнить баланс Peels"><i></i><span id="balance"></span></button>
<button data-action="cart" class="cart" aria-label="Корзина"><span data-icon="cart"></span><b id="count">0</b></button>
<button class="mobile-menu" data-action="menu">Меню <span data-icon="menu"></span></button>
</div>
</nav>
`)
if(fullCatalog){
 for(const link of all('nav a[href="catalog.html"]')){
  link.classList.add('active')
  link.setAttribute('aria-current','page')
 }
 $('.tabs .active').textContent='Catalog.page'
}
const heading=fullCatalog?'h1':'h2'
$('#catalog').insertAdjacentHTML('beforeend',`
<div class="center">
<div class="games" id="games"></div>
<${heading}>Каталог скинов</${heading}>
<p>1 Peels = 1,6 ₽</p>
<div class="search"><input type="search" id="query" aria-label="Поиск по названию" placeholder="Название скина" autocomplete="off"><button id="filters" aria-expanded="false" aria-controls="filter-options"><span data-icon="sliders"></span> Фильтры</button></div>
</div>
<div id="filter-options" hidden></div>
<div class="toolbar"><span id="found" role="status"></span><select id="sort" aria-label="Сортировка"><option value="">По умолчанию</option><option value="up">Сначала дешевле</option><option value="down">Сначала дороже</option><option value="float">По Float</option></select></div>
<div id="cards" class="grid"></div>
<div class="center" id="more"></div>
`)
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const listOrder=[
 'rust-popstar-nailgun','tf2-warhawk-grenade-launcher','rust-pumpkin-hammer',29,
 20,'tf2-pyro-shark','rust-paititi-bone-knife','rust-abyss-sap',
 'tf2-bread-bite','rust-rainbow-pony-thompson','rust-demonic-deer-skull','tf2-shooting-star',
 55,32,60,38,23,26,42,8
].map(item)
const inventory=[...listOrder,...products.filter(p=>!listOrder.includes(p))]
const initialLimit=fullCatalog?inventory.length:8
let game='',limit=initialLimit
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
 if(reset)limit=initialLimit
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

sync()
// A browser may restore the previous page from memory after shopping on the other page.
addEventListener('pageshow',event=>{
 if(!event.persisted)return
 state=loadState()
 sync()
})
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
 const {action,id,sum,game:chosen}=el.dataset
 const slot=el.closest('.buy-slot')
 if(sum){el.form.elements.amount.value=fmt(sum*100);calculate(el.form);return}
 if(chosen!==undefined){
  game=chosen;filters();catalog()
  if(e.detail===0)$('#games [aria-pressed=true]').focus({preventScroll:true})
  return
 }
 if(!action){
  if(el.matches('a[href="catalog.html"]')&&fullCatalog){
   e.preventDefault()
   if(!el.closest('dialog')||panel.classList.contains('menu'))scrollTo(0,0)
  }
  if(panel.open&&el.matches('a[href^="#"],a[href^="index.html#"],a[href="catalog.html"]'))panel.close()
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
