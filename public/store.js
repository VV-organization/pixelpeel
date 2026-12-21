const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const icons = {
  heart:'<path d="M12 21 3.5 12.5C-2 6 6 0 12 6.5 18 0 26 6 20.5 12.5Z"/>',
  cart:'<path d="M2 3h3l3 13h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  menu:'<path d="M2 9h20M2 15h20"/>',
  user:'<circle cx="12" cy="7.4" r="4.2"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  pause:'<path d="M9 6v12m6-12v12"/>',
  play:'<path d="M6 4v16l13-8Z"/>',
  sliders:'<path d="M2 7h4m5 0h11M2 17h11m5 0h4"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  plus:'<path d="M12 2v20M2 12h20"/>',
  arrow:'<path d="M2 12h19m-7-7 7 7-7 7"/>'
}
function icon(name,size=20){
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
}
const fmt = n => (n/100).toLocaleString('ru-RU',{maximumFractionDigits:2})
const peels = n => fmt(n)+' Peels'
const rub = n => fmt(Math.round(n*1.6))+' ₽'
const item = id => products.find(p=>p.id===String(id))
const photo = p => '<img src="skins/'+p.id+'.webp" alt="'+p.name+'" loading="lazy">'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const key='pixelpeel-v1'
const emptyState=()=>({cart:[],favorites:[],balance:0,history:[],trade:''})
function loadState(){
 try{return {...emptyState(),...JSON.parse(localStorage.getItem(key))}}
 catch{return emptyState()}
}
let state=loadState()
function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{notify('Браузер не сохранил изменения. Проверьте настройки хранилища.')}
}
const total=()=>state.cart.reduce((n,id)=>n+item(id).price,0)
const shortfall=()=>Math.max(0,total()-state.balance)
function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')}
function minor(input){
 const value=input.trim().replaceAll(/\s/g,'').replace(',','.')
 return /^\d{1,9}(\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):0
}
const panel=$('#panel')
const closeBtn='<button data-action="close" class="close" aria-label="Закрыть">'+icon('close')+'</button>'
function show(title,body,kind=''){
 const open=panel.open
 panel.className=kind
 panel.innerHTML=`<header><h2 id="title" tabindex="-1">${title}</h2>${closeBtn}</header><div class="content">${body}</div>`
 if(!open)panel.showModal()
 panel.scrollTop=0
 $('#title').focus({preventScroll:true})
}
function notify(message,cartLink=false){
 $('.toast')?.remove()
 const toast=document.createElement('div')
 toast.className='toast'
 toast.innerHTML='<span role="status"></span>'+(cartLink?'<a href="#cart" data-action="cart">Перейти в корзину</a>':'')+'<button aria-label="Закрыть уведомление" data-action="dismiss">'+icon('close')+'</button>'
 ;(panel.open?panel:document.body).append(toast)
 requestAnimationFrame(()=>toast.firstChild.textContent=message)
 const timeout=setTimeout(()=>{if(!toast.matches(':hover, :focus-within'))toast.remove()},6500)
 toast.onfocusin=()=>clearTimeout(timeout)
}
function purchase(p){
 return state.cart.includes(p.id)
  ? '<a class="buy" href="#cart" data-action="cart">Перейти в корзину</a>'
  : '<button class="buy" data-action="add" data-id="'+p.id+'">'+icon('plus',16)+'В корзину</button>'
}
function heart(p){
 const on=state.favorites.includes(p.id)
 return `<button class="heart" data-action="favorite" data-id="${p.id}" aria-label="${on?'Убрать из избранного':'В избранное'} · ${p.name}" aria-pressed="${on}">${icon('heart')}</button>`
}
const buySlot=p=>`<div class="buy-slot" data-product="${p.id}">${purchase(p)}</div>`
function sync(id){
 $('#balance').textContent=peels(state.balance)
 $('#count').textContent=state.cart.length
 $('.cart').setAttribute('aria-label','Корзина, товаров '+state.cart.length)
 all('.buy-slot').forEach(slot=>{
  if(id===undefined||id===slot.dataset.product)slot.innerHTML=purchase(item(slot.dataset.product))
 })
 all('.heart').forEach(node=>{
  const p=item(node.dataset.id), on=state.favorites.includes(p.id)
  node.setAttribute('aria-pressed',on)
  node.setAttribute('aria-label',(on?'Убрать из избранного':'В избранное')+' · '+p.name)
 })
}
function card(p){
 return `<article class="card">
 <div class="meta">${p.game} ${p.float?' / '+p.float.toFixed(6):''}</div>${heart(p)}
 <button class="art" data-action="quick" data-id="${p.id}" aria-label="Быстрый просмотр · ${p.name}">${photo(p)}</button>
 <a class="name" href="#skin/${p.id}" data-action="product" data-id="${p.id}">${p.name}</a>
 <div class="cost">${peels(p.price)} <span>${rub(p.price)}</span></div>
 ${buySlot(p)}</article>`
}
function quick(p,full=false){
 const details=[['Игра',p.game],['Категория',p.category],['Редкость',p.rarity],['Состояние',p.condition],['Float',p.float?.toFixed(6)]]
 const similar=products.filter(o=>o.game===p.game&&o.id!==p.id&&o.category===p.category).slice(0,3)
 show(p.name,`<div class="preview"><div class="visual">${heart(p)}<button class="zoom" aria-label="Увеличить изображение" aria-pressed="false" data-action="zoom">${photo(p)}</button></div>
 <div><dl>${details.filter(r=>r[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
 <div class="cost">${peels(p.price)} <span>${rub(p.price)}</span></div>${buySlot(p)}
 ${full?'':`<a class="more-detail" href="#skin/${p.id}" data-action="product" data-id="${p.id}">Подробнее о скине ${icon('arrow',16)}</a>`}</div></div>
 ${full&&similar.length?'<h3>Похожие скины</h3><div class="grid">'+similar.map(card).join('')+'</div>':''}`,'wide')
}
function empty(text){
 return `<div class="empty"><p>${text}</p><a href="catalog.html" class="buy">Открыть каталог</a></div>`
}
function favorites(){
 show('Избранное',state.favorites.length?'<div class="grid">'+state.favorites.map(id=>card(item(id))).join('')+'</div>':empty('Нажмите на сердце рядом со скином, чтобы сохранить его здесь.'),'wide favorites')
}
const tradeField=()=>`<label>Ссылка на обмен Steam<input name="trade" type="url" required value="${esc(state.trade)}" placeholder="https://steamcommunity.com/tradeoffer/new/…" autocomplete="off"></label>
<a class="hint" href="https://steamcommunity.com/my/tradeoffers/privacy" target="_blank" rel="noopener">Где взять ссылку на обмен?</a>`
const errorBox='<p class="error" role="alert"></p>'
function readTrade(form){
 const input=form.elements.trade
 let ok=false
 try{
  const u=new URL(input.value)
  ok=u.origin==='https://steamcommunity.com'&&/^\/tradeoffer\/new\/?$/.test(u.pathname)&&/^\d+$/.test(u.searchParams.get('partner'))&&/^[\w-]{6,}$/.test(u.searchParams.get('token')||'')&&!u.username&&!u.password
 }catch{}
 if(!ok){
  form.querySelector('.error').textContent='Вставьте полную ссылку Steam с параметрами partner и token.'
  input.focus()
  return false
 }
 state.trade=input.value
 return true
}
function account(){
 show('Личный кабинет',`<div class="row"><span>Баланс</span>${peels(state.balance)}</div>
 <button class="buy" data-action="balance">Пополнить баланс</button>
 <form id="profile">${tradeField()}${errorBox}<button class="outline">Сохранить ссылку</button></form>
 <h3>История</h3>${state.history.length?state.history.map(h=>`<div class="history"><small>${esc(h.date)}</small><div class="row"><span>${esc(h.label)}</span><span>${esc(h.sum)}</span></div></div>`).join(''):'<p>Здесь появятся ваши покупки и пополнения.</p>'}`)
 $('#profile').onsubmit=e=>{
  e.preventDefault()
  if(readTrade(e.target)){save();e.target.querySelector('.error').textContent='';notify('Ссылка сохранена')}
 }
}
function record(label,sum){
 state.history.unshift({label,sum,date:new Date().toLocaleString('ru-RU')})
 save()
 sync()
}
function cart(){
 if(!state.cart.length)return show('Корзина',empty('Корзина пока пуста.'),'basket')
 const due=shortfall()
 show('Корзина',state.cart.map(id=>{
  const p=item(id)
  return `<div class="line">${photo(p)}<div>${p.name}<small>${peels(p.price)}</small></div><button data-action="remove" data-id="${id}" aria-label="Удалить ${p.name}">${icon('close')}</button></div>`
 }).join('')+`
 <dl><div><dt>Способ оплаты</dt><dd>Баланс Peels</dd></div><div><dt>На балансе</dt><dd>${peels(state.balance)}</dd></div></dl>
 <div class="row"><span>Итого</span>${peels(total())}</div>
 ${due?`<p>Не хватает ${peels(due)}</p><button class="buy" data-action="deficit">Пополнить баланс</button>`:
 '<form id="checkout">'+tradeField()+errorBox+'<button class="buy">Оплатить '+peels(total())+'</button></form>'}
 <a href="catalog.html" class="more-detail">Вернуться в каталог</a>`,'basket')
 if(!due)$('#checkout').onsubmit=e=>{
  e.preventDefault()
  if(!readTrade(e.target)||!state.cart.length||shortfall())return
  const names=state.cart.map(id=>item(id).name).join(', '), amount=total()
  state.balance-=amount
  state.cart=[]
  record(names,'−'+peels(amount))
  show('Заказ оформлен','<p>'+names+'</p><div class="row"><span>Списано</span>'+peels(amount)+'</div><button class="buy" data-action="account">История покупок</button><a href="catalog.html" class="more-detail">К каталогу</a>')
 }
}
function calculator(steam=false,amount=100000,back=false){
 const unit=steam?'₽':'Peels'
 return `<form class="fund" data-type="${steam?'steam':'balance'}" data-back="${back}">
 <label>${steam?'Сумма на кошелёк Steam':'Сколько Peels зачислить'}<span class="field"><input autocomplete="off" inputmode="decimal" name="amount" maxlength="15" value="${fmt(amount)}" required><span>${unit}</span></span></label>
 <div class="presets">${(steam?[500,1000,2000,5000]:[500,1000,2500,5000]).map(n=>`<button type="button" data-sum="${n}" class="${amount===n*100?'chosen':''}">${fmt(n*100)}</button>`).join('')}</div>
 ${steam?'<label>Steam ID<input name="steamId" inputmode="numeric" maxlength="17" placeholder="17 цифр" required></label><div class="row"><span>Комиссия 5%</span><output class="fee">50 ₽</output></div>':'<p>1 Peels = 1,6 ₽</p>'}
 <p>Способ оплаты: Банковская карта или СБП</p>
 <div class="row"><span>К оплате</span><output class="due">${steam?'1 050 ₽':rub(amount)}</output></div>
 ${errorBox}<button class="buy">${steam?'Пополнить Steam':'Пополнить баланс'}</button>
 ${back?'<button type="button" class="more-detail" data-action="cart">Назад в корзину</button>':''}</form>`
}
function balance(back){
 show('Пополнение Peels',calculator(false,back?shortfall():100000,back))
}
function calculate(form){
 const sum=minor(form.elements.amount.value), steam=form.dataset.type==='steam'
 const fee=Math.round(sum*.05)
 form.querySelector('.error').textContent=''
 form.querySelectorAll('[data-sum]').forEach(b=>b.classList.toggle('chosen',sum==b.dataset.sum*100))
 if(steam)form.querySelector('.fee').textContent=fmt(fee)+' ₽'
 form.querySelector('.due').textContent=steam?fmt(sum+fee)+' ₽':rub(sum)
 return sum
}
document.addEventListener('input',e=>{
 if(e.target.form?.matches('.fund'))calculate(e.target.form)
})
document.addEventListener('submit',e=>{
 const form=e.target
 if(!form.matches('.fund'))return
 e.preventDefault()
 const sum=calculate(form), steam=form.dataset.type==='steam', back=form.dataset.back==='true'
 const err=form.querySelector('.error')
 if(!sum){err.textContent='Введите сумму больше нуля с точностью до сотых.';form.elements.amount.focus();return}
 if(steam&&!/^\d{17}$/.test(form.elements.steamId.value)){err.textContent='В Steam ID должно быть 17 цифр.';form.elements.steamId.focus();return}
 const due=form.querySelector('.due').textContent
 const id=steam?form.elements.steamId.value:''
 show(steam?'Пополнить Steam':'Пополнить баланс',`
 <div class="row"><span>${steam?'Steam ID':'Баланс после пополнения'}</span>${steam?id:peels(state.balance+sum)}</div>
 <div class="row"><span>К зачислению</span>${steam?fmt(sum)+' ₽':peels(sum)}</div>
 <p>Способ оплаты: Банковская карта или СБП</p>
 <button class="buy" id="confirm">Оплатить ${due}</button>
 <button class="more-detail" id="edit">Изменить сумму</button>`)
 $('#edit').onclick=()=>{
  if(form.isConnected)panel.close()
  else show('Пополнение Peels',calculator(false,sum,back))
 }
 $('#confirm').onclick=()=>{
  if(!steam)state.balance+=sum
  record(steam?'Steam · '+id:'Пополнение Peels','+'+(steam?fmt(sum)+' ₽':peels(sum)))
  if(back){cart();notify('Баланс пополнен на '+peels(sum));return}
  show(steam?'Пополнение Steam':'Баланс пополнен',`<div class="row"><span>${steam?'Steam ID '+id:'На балансе'}</span>${steam?fmt(sum)+' ₽':peels(state.balance)}</div><button class="buy" data-action="${state.cart.length?'cart':'account'}">${state.cart.length?'Перейти в корзину':'Личный кабинет'}</button>`)
 }
})
