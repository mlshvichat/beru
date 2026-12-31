const $=s=>document.querySelector(s),modal=$('dialog'),toast=$('#toast'),tabs=document.querySelectorAll('nav button'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let lists,cart=false,timer
try{lists=JSON.parse(localStorage.beruFamily1)}catch{}
if(!lists?.length)lists=[{title:"Мои покупки",items:[]}]
const current=()=>lists[0].items
function save(){try{localStorage.beruFamily1=JSON.stringify(lists)}catch{$('#info').append(' · Без сохранения')}}
function render(){
current().forEach(row=>row.id??=uid());let items=current(),total=items.length,n=items.filter(x=>x.done).length
$('h1').textContent=lists[0].title
$('#status').textContent=n===total&&n?'Всё куплено!':'Осталось купить'
$('#num').textContent=total-n;$('#num').style.fontSize=total-n>99?'clamp(38px,7vw,77px)':''
$('#info').textContent='В корзине '+n+' из '+total
$('progress').max=total||1;$('progress').value=n
tabs[0].textContent='Купить · '+(total-n);tabs[1].textContent='В корзине · '+n
for(let i=0;i<2;i++)tabs[i].classList.toggle('on',i===+cart)
$('#rows').innerHTML=cats.map((c,k)=>{
let rows=items.map((x,i)=>x.done===cart&&x.cat===k?'<div class="row '+(cart?'done':'')+'"><button data-item="'+i+'" role="checkbox" aria-checked="'+cart+'"><i>'+(cart?'✓':'')+'</i><span>'+esc(x.name)+'</span><em>'+esc(x.qty)+'</em></button><button class="more" data-edit="'+i+'" aria-label="Изменить '+esc(x.name)+'">•••</button></div>':'').filter(Boolean)
return rows.length?'<h3 id=cat'+k+'>'+c+'<small>'+rows.length+'</small></h3><article>'+rows.join('')+'</article>':''}).join('')||'<div class="empty">'+(cart?'В корзине пока пусто':total?'Всё в корзине!':'Добавь товар кнопкой «＋»')+'</div>'
const headings=[...document.querySelectorAll('h3')]
const short=['Овощи и фрукты','Мясо','Молочное','Консервы','Бакалея','Хлеб','Напитки','Детское','Для дома','Рыба','Сладкое','Заморозка','Другое']
$('#jump').innerHTML=headings.map((h,i)=>{
 h.dataset.id=String(i+1).padStart(2,'0')
 return headings.length<2?'':'<button data-to="'+h.id+'">'+short[+h.id.slice(3)]+'</button>'
}).join('')
$('footer span').textContent=String(n).padStart(2,'0')+' / '+String(total).padStart(2,'0')
storefront(total,n,headings);sharingState();save()}
function popup(title,html){
toast.hidden=true
modal.innerHTML='<div class="line"><h2>'+title+'</h2><button id="close" aria-label="Закрыть">✕</button></div>'+html
modal.querySelectorAll('button').forEach(b=>{if(!b.closest('form'))b.type='button'});$('#close').onclick=()=>modal.close()
if(!modal.open)modal.showModal()
modal.scrollTop=0}
function refresh(){drafting=false;modal.close();toast.hidden=true;cart=false;render();window.scrollTo(0,0)}
function undo(msg,fn){
clearTimeout(timer);toast.innerHTML=msg+' <button>Отменить</button>';toast.hidden=false
$('#toast button').onclick=()=>{fn();toast.hidden=true;render()}
timer=setTimeout(()=>toast.hidden=true,4000)}
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
$('#jump').onclick=e=>{if(e.target.id==='depart')return chooseDepartment();let target=e.target.dataset.to;if(target)$('#'+target).scrollIntoView({behavior:motion()?'smooth':'instant'})}
$('#rows').onclick=e=>{
let b=e.target.closest('button');if(!b)return
if(b.dataset.edit!=null)return edit(+b.dataset.edit)
if(!b.hasAttribute('data-item'))return;let x=current()[+b.dataset.item];const before=x.done;x.done=!before
const next=b.parentElement.nextElementSibling?.querySelector('[data-item]'),y=next?.getBoundingClientRect().top
render()
if(motion()){
 const following=next&&$('[data-item="'+next.dataset.item+'"]')
 if(following)following.animate([{transform:'translateY('+Math.max(0,Math.min(60,y-following.getBoundingClientRect().top))+'px)',opacity:.5},{transform:'none',opacity:1}],{duration:180})
 $('.poster img').animate([{transform:'none'},{transform:'translateY(-5px) rotate(4deg)'},{transform:'none'}],{duration:320})
 $('#num').animate([{opacity:.55},{opacity:1}],{duration:200})
}
undo(x.done?'В корзине':'Вернули в список',()=>{let found=current().find(v=>v.id===x.id);if(found)found.done=before})}
tabs.forEach((t,i)=>t.onclick=()=>{if(i===2)return edit();cart=!!i;render();if($('nav').getBoundingClientRect().top<=1)$('h1').scrollIntoView()})
function edit(i){
let x=current()[i]||{name:'',qty:'',cat:12,done:false}
popup(i==null?'Добавить товар':'Изменить товар','<form><label>Товар<input required id="name" value="'+esc(x.name)+'" placeholder="Например, молоко"></label><label>Количество<input id="qty" value="'+esc(x.qty)+'" placeholder="1 л"></label><label>Отдел<select>'+(i==null?'<option value="-1">Определить автоматически</option>':'')+cats.map((c,k)=>'<option value="'+k+'" '+(i!=null&&x.cat===k?'selected':'')+'>'+c+'</option>').join('')+'</select></label><button class="primary">Сохранить</button></form>'+(i!=null?'<button class="danger">Удалить товар</button>':''))
$('form').onsubmit=e=>{e.preventDefault();let name=$('#name').value.trim(),cat=+$('select').value;if(!name)return
Object.assign(x,{name,qty:$('#qty').value.trim(),cat:cat<0?category(name):cat})
if(i==null){current().unshift(x);cart=false}
modal.close();render();if(i==null)document.querySelector('[data-item="0"]').scrollIntoView({block:'center'})}
if(i!=null)$('.danger').onclick=()=>{let arr=current();arr.splice(i,1);modal.close();render();undo('Товар удалён',()=>current().splice(i,0,x))}}
$('#new').onclick=()=>startDraft()
$('#library').onclick=()=>{
popup('Мои списки','<p>Личные списки остаются в этом браузере. Общие обновляются при открытии.</p>'+lists.map((l,i)=>'<div class="line"><button class="saved" data-open="'+i+'">'+esc(l.title)+'<br><small class="muted">'+(l.room?'Общий · ':'')+(i?'':'Открыт · ')+'Осталось '+l.items.filter(x=>!x.done).length+' из '+l.items.length+'</small></button>'+(lists.length>1?'<button data-del="'+i+'" aria-label="Удалить список">✕</button>':'')+'</div>').join('')+'<button class="secondary">＋ Новый список</button><button id="again">Снять галочки в текущем списке</button>')
modal.querySelector('.secondary').onclick=()=>startDraft()
modal.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{lists.unshift(...lists.splice(+b.dataset.open,1));refresh()})
modal.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{let i=+b.dataset.del;if(confirm(lists[i].room?'Убрать общий список только с этого устройства? Другие сохранят доступ.':'Удалить «'+lists[i].title+'»?')){lists.splice(i,1);refresh()}})
$('#again').onclick=()=>{if(confirm('Снять все отметки в «'+lists[0].title+'»?')){current().forEach(x=>x.done=false);refresh()}}}
