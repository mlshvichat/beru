let drafting=false
function startDraft(){
 modal.close()
 drafting=!!current().length||!!lists[0].room
 cart=false;render();scrollTo(0,0)
}
$('#return').onclick=()=>refresh()
const example='Молоко 1 л, сыр 200 г, багет\nЯблоки 2 кг\nПомидоры черри 2 пачки\nОливковое масло\nГовядина 1 кг, яйца 10 шт.'
function storefront(total,n,headings){
 let welcome=drafting||!total&&!lists[0].room&&!cart
 $('#return').hidden=!drafting;$('#single').hidden=drafting;$('#start').hidden=!welcome;$('main').hidden=welcome
 if(!welcome&&!total&&cart){cart=false;return render()}
 if(headings.length>1)$('#jump').insertAdjacentHTML('afterbegin','<button id="depart">Все отделы ↓</button>')
 if(total&&total===n&&!cart){
 $('#rows').innerHTML='<div class="finish"><img src="tomato.svg" alt=""><strong class="stamp">ВСЁ В КОРЗИНЕ</strong><br><button class="primary" id="check">Проверить покупки · '+n+'</button><button id="repeat">Купить ещё раз</button></div>'
 $('#check').onclick=()=>tabs[1].click()
 $('#repeat').onclick=()=>{if(confirm('Снять все отметки в этом списке?')){current().forEach(x=>x.done=false);refresh()}}
 }
 if(cart&&!n)$('#rows').innerHTML='<div class="empty">В корзине пока пусто<br><button id="toBuy">← Вернуться к покупкам</button></div>'
 if($('#toBuy'))$('#toBuy').onclick=()=>tabs[0].click()
 $('#share').setAttribute('title','Поделиться списком')
 tabs.forEach((b,i)=>{if(i<2)b.setAttribute('aria-pressed',cart===!!i)})
}
function chooseDepartment(){
 popup('К какому отделу?','<div id="departments">'+[...document.querySelectorAll('#rows h3')].map(h=>'<button data-go="'+h.id+'">'+h.innerHTML+'</button>').join('')+'</div>')
 $('#departments').onclick=e=>{let b=e.target.closest('button');if(!b)return;modal.close();$('#'+b.dataset.go).scrollIntoView({behavior:motion()?'smooth':'instant'})}
}
function paste(raw='',title=''){
 popup('Новый список','<p>Вставь сообщение целиком или напиши товары через запятую.</p><input id="title" placeholder="Название списка" maxlength="60" aria-label="Название списка"><textarea id="draft" aria-label="Товары" placeholder="Яблоки 1 кг, сыр, молоко"></textarea><button class="primary" id="parse">Разобрать список →</button><button id="trial">Попробовать пример</button>')
 $('#title').value=title;$('#draft').value=raw
 $('#parse').onclick=()=>review($('#draft').value,$('#title').value)
 $('#trial').onclick=()=>review(example,$('#title').value)
}
function review(raw,title=''){
 let items=lines(raw).map(parse)
 if(!items.length){let input=modal.open?$('#draft'):$('#raw');input.focus();input.setCustomValidity('Добавь хотя бы один товар');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
 let groups=[...new Set(items.map(i=>i.cat))].sort((a,b)=>a-b)
 popup('Проверь покупки','<input id="title" aria-label="Название списка" placeholder="Название списка · по желанию" maxlength="60"><div class="muted" id="sub"></div><div id="review">'+groups.map(k=>'<div><h4>'+cats[k]+'</h4>'+items.map((x,i)=>x.cat===k?'<div class="line" data-index="'+i+'"><input aria-label="Товар '+(i+1)+'" maxlength="300" value="'+esc(x.name)+'"><input maxlength="100" aria-label="Количество '+(i+1)+'" placeholder="Кол-во" value="'+esc(x.qty)+'"><button aria-label="Убрать товар">×</button></div>':'').join('')+'</div>').join('')+'</div><button class="primary" id="make"></button><button id="back">← Изменить текст</button>')
 $('#title').value=title
 const read=()=>[...document.querySelectorAll('#review .line')].map(line=>{
 let [a,b]=line.querySelectorAll('input'),name=a.value.trim()
 return {name,qty:b.value.trim(),cat:category(name),done:false}
 }).filter(x=>x.name)
 function count(){let result=read();$('#make').disabled=!result.length;$('#make').textContent='Создать список · '+result.length;$('#sub').textContent='Отделов: '+new Set(result.map(x=>x.cat)).size+' · Названия и количество можно менять'}
 $('#review').oninput=count
 $('#review').onclick=e=>{if(e.target.tagName==='BUTTON'){let row=e.target.parentNode,g=row.parentNode;row.remove();if(!g.querySelector('input'))g.remove();count()}}
 count()
 $('#make').onclick=()=>{
 let clean=read();if(!clean.length)return
 if(!current().length&&!lists[0].room&&lists.length===1)lists.pop()
 lists.unshift({title:$('#title').value.trim()||(!lists.length?'Мои покупки':'Покупки №'+(lists.length+1)),items:clean})
 $('#raw').value='';refresh()
 }
 $('#back').onclick=()=>{
 const edited=[...document.querySelectorAll('#review .line')].map(line=>{
 const [a,b]=line.querySelectorAll('input'),x=items[line.dataset.index]
 return x.name===a.value&&x.qty===b.value?null:true})
 const text=edited.length!==items.length||edited.some(Boolean)?read().map(x=>[x.name,x.qty].filter(Boolean).join(' ')).join('\n'):raw
 paste(text,$('#title').value)
 }
}
$('#begin').onclick=()=>review($('#raw').value)
$('#sample').onclick=()=>{$('#raw').value=example;$('#raw').setCustomValidity('');review(example)}
$('#clip').onclick=async()=>{try{const t=await navigator.clipboard.readText();if(!t)throw Error();$('#raw').value=t;$('#raw').setCustomValidity('');review(t)}catch{$('#raw').focus();notice('Зажми поле и выбери «Вставить»')}}
$('#single').onclick=()=>edit()
