const endpoint='https://beru-sync-k93f.uymxgtn0674341.chatgpt.site/'
const uid=()=>crypto.randomUUID().replaceAll('-','')
const payload=l=>structuredClone({title:l.title,items:l.items})
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
async function request(body){
 let r=await fetch(endpoint,{method:'POST',credentials:'omit',body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status===404?'Ссылка больше не действует':r.status===400||r.status===413?'Проверь размер списка и длину названий':'Сервер недоступен')
 let v=await r.json()
 if(!v.rev&&!v.ok)throw Error('Сервер недоступен')
 return v
}
function merge(base,local,remote){
 const before=new Map(base.items.map(i=>[i.id,i])),now=new Map(local.items.map(i=>[i.id,i]))
 const items=remote.items.filter(i=>!before.has(i.id)||now.has(i.id)).map(x=>{
 const a=before.get(x.id),b=now.get(x.id)
 if(a&&b)for(const k of ['name','qty','cat','done'])if(a[k]!==b[k])x[k]=b[k]
 return x})
 const keys=new Set(items.map(i=>i.id))
 return {title:remote.title,items:[...local.items.filter(i=>!before.has(i.id)&&!keys.has(i.id)),...items]}
}
const pending=new Set()
function sharingState(){
 let l=lists[0]
 $('#share').disabled=!l.items.length&&!l.room
 $('#share').style.opacity=$('#share').disabled?.5:1
 $('#sync').textContent=l.room?'● Общий список · '+(l.error||(!eq(payload(l),l.base)?'Отправка…':'Синхронизирован')):''
 $('#sync').className=l.error?'error':''
 if(l.room&&!l.error&&!eq(payload(l),l.base))queueMicrotask(()=>sync(l))
}
async function sync(l){
 if(!l.room||pending.has(l))return
 pending.add(l)
 try{
 for(let i=0;i<5&&l.room;i++){
 const data=payload(l),dirty=!eq(data,l.base),id=l.room
 if(!dirty&&(modal.open||document.hidden))break
 let v=await request({op:dirty?'save':'read',id,rev:l.rev,data:dirty?data:undefined})
 if(id!==l.room)return
 delete l.error
 if(v.data){
 if(modal.open)break
 const merged=merge(l.base,payload(l),structuredClone(v.data))
 const finished=l.items.some(x=>!x.done)&&merged.items.length&&merged.items.every(x=>x.done)
 l.base=v.data;l.rev=v.rev;Object.assign(l,merged)
 if(l===lists[0]){render();if(finished)notice('Всё куплено!')}
 }else if(dirty){l.base=data;l.rev=v.rev}
 save()
 if(eq(payload(l),l.base))break
 }
 }catch(e){l.error=e.message==='Ссылка больше не действует'?e.message:'Нет связи · проверим снова';save()}
 finally{pending.delete(l);if(l===lists[0]){if(!l.error&&modal.open&&!eq(payload(l),l.base))return;sharingState()}}
}
function notice(msg){clearTimeout(timer);toast.textContent=msg;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,3400)}
setInterval(()=>{for(let l of lists)if(l.room&&(l===lists[0]||!eq(payload(l),l.base)))sync(l)},5000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(lists[0])})
function link(id){return location.href.split('#')[0]+'#list='+id}
function showLink(l,id,live){
 const url=link(id)
 popup(live?'Покупать вместе':'Отправить копию','<div class="slip"><img src="tomato.svg" alt="">'+esc(l.title)+'</div><p>'+(live?'Все, у кого есть эта ссылка, смогут менять список. Изменения видны через несколько секунд. Ссылка действует 90 дней после последней правки.':'По ссылке откроется независимая копия с текущими отметками. Ссылка доступна 30 дней.')+'</p><input id="url" aria-label="Ссылка" readonly><button id="send" class="primary">Поделиться…</button><button id="copy" class="secondary">Скопировать ссылку</button><p id="hint"></p>')
 $('#url').value=url;$('#url').onclick=e=>e.target.select()
 $('#send').hidden=!navigator.share
 $('#send').onclick=async()=>{try{await navigator.share({title:'Беру',text:l.title,url})}catch(e){if(e.name!=='AbortError'&&$('#hint'))$('#hint').textContent='Скопируй ссылку вручную'}}
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('#copy').textContent='Ссылка скопирована ✓'}catch{$('#url').select();$('#hint').textContent='Выбери «Скопировать» в меню выделения.'}}
}
async function createLink(l,mode){
 if(mode==='live'&&l.room)return showLink(l,l.room,true)
 const data=payload(l)
 if(data.items.length>500||data.items.some(x=>x.name.length>300||x.qty.length>100)||new Blob([JSON.stringify(data)]).size>99000){$('#hint').textContent='Максимум 500 товаров, 300 символов в названии и 99 КБ на список.';return}
 const hint=$('#hint');hint.textContent='Готовим ссылку…'
 modal.querySelectorAll('.ticket').forEach(b=>b.disabled=true)
 try{
 const v=await request({op:'create',mode,data})
 if(mode==='live'){Object.assign(l,{room:v.id,owner:v.owner,rev:1,base:data});save();if(l===lists[0])render()}
 if(hint.isConnected&&modal.open)showLink(l,v.id,mode==='live')
 }catch{hint.textContent='Не удалось создать ссылку. Проверь соединение и повтори.';modal.querySelectorAll('.ticket').forEach(b=>b.disabled=false)}
}
$('#share').onclick=()=>{
 const l=lists[0]
 popup('Поделиться','<div class="slip">'+esc(l.title)+' · '+l.items.length+'</div><p>Доступ получит каждый, кому перешлют ссылку.</p><button class="ticket" id="live"><b>↗</b>'+(l.room?'Ссылка на общий список':'Покупать вместе')+'<small>Общие товары и галочки. Можно добавлять покупки с двух телефонов.</small></button><button class="ticket" id="snapshot"><b>↗</b>Отправить копию<small>У каждого будет свой список. Галочки не связаны.</small></button>'+(l.owner?'<button class="danger" id="stop">Закрыть общий доступ</button>':l.room?'<button id="leave">Оставить личную копию</button>':'')+'<p id="hint"></p>')
 $('#live').onclick=()=>createLink(l,'live')
 $('#snapshot').onclick=()=>createLink(l,'copy')
 const detach=()=>{for(const k of ['room','owner','base','rev','error'])delete l[k];refresh()}
 if($('#leave'))$('#leave').onclick=detach
 if($('#stop'))$('#stop').onclick=async()=>{
 if(!confirm('Отключить ссылку и удалить общий список с сервера? Скачанные копии останутся на устройствах.'))return
 try{await request({op:'stop',id:l.room,owner:l.owner});detach()}catch(e){if(e.message==='Ссылка больше не действует')detach();else $('#hint').textContent='Не удалось закрыть доступ. Попробуй снова.'}}
}
async function join(){
 const id=location.hash.match(/^#list=([a-f0-9]{32})$/)?.[1]
 if(!id)return
 popup('Открываем список','<p>Получаем покупки…</p>')
 try{
 let v=await request({op:'read',id})
 if(!modal.open||!location.hash.includes(id))return
 let live=v.mode==='live'
 popup(live?'Общий список':'Копия списка','<div class="slip">'+esc(v.data.title)+' · '+v.data.items.length+'</div><p>'+v.data.items.slice(0,5).map(x=>esc(x.name)).join(', ')+(v.data.items.length>5?'…':'')+'</p><p>'+(live?'Твои изменения увидят все участники.':'Отметки будут только на этом устройстве.')+'</p><button id="join" class="primary">'+(live?'Покупать вместе':'Сохранить копию')+'</button>')
 $('#join').onclick=()=>{
 let index=lists.findIndex(x=>x.room===id)
 if(index>=0)lists.unshift(...lists.splice(index,1))
 else{
 if(lists.length===1&&!current().length&&!lists[0].room)lists.pop()
 lists.unshift({...v.data,...(live?{room:id,rev:v.rev,base:structuredClone(v.data)}:{})})
 }
 refresh();sync(lists[0])}
 }catch(e){popup('Список недоступен','<p>'+(e.message==='Ссылка больше не действует'?e.message:'Не удалось подключиться. Попробуй открыть ссылку ещё раз.')+'</p>')}
}
modal.addEventListener('close',()=>{if(location.hash.startsWith('#list='))history.replaceState(null,'',location.pathname+location.search)})
window.addEventListener('hashchange',join)
render();if(location.hash)join();else sync(lists[0])
