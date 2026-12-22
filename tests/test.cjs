const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(process.argv[2]||'ContentFactory.html','utf8').split('<script>')[1].split('</script>')[0];
let saved,answers=[],fail=0;
function boot(){
 const els={},el=id=>els[id]??={focus(){},value:'',classList:{toggle(){},remove(){}},style:{}};
 const ctx=vm.createContext({document:{getElementById:el,body:el('body'),querySelectorAll:()=>[]},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},setTimeout(){},clearTimeout(){},prompt:()=>answers.shift(),confirm:()=>true});
 vm.runInContext(src,ctx);return code=>vm.runInContext(code,ctx)
}
let run=boot()
function check(id,label,cmd,expected){
 let value;try{value=run(cmd)}catch(e){value=e.message}
 let ok=value===expected;if(!ok)fail++;
 console.log(id,ok?'OK  ':'FAIL',label,'→',value)
}
check('01','Три пробела',"suggest('   ');state.chats.length",0)
check('02','Тема «День науки»',"suggest('День науки');active().messages[1].body.includes('День науки')?'Пост':'Нет'",'Пост')
check('03','Пустой текст',"editBody(1,' ');submitReview(1);state.materials.length||$('toast').textContent",'Введите текст материала')
run("editBody(1,'Начало в 12:00');saveDraftFrom(1);regenerateLast(1)")
run=boot()
check('04','После перезапуска',"active().messages[1].body+' / v'+active().messages[2].version",'Начало в 12:00 / v2')
check('05','Отправка v1',"submitReview(1);var x=state.materials[0];x.status+' / '+x.submittedBy",'На проверке / Аня Соколова')
check('06','Чужие права',"changeStatus(x.id,'Утверждён');showView('users');x.status+' / '+currentView",'На проверке / chat')
check('07','Сбой шаблона',`var fn=makeBody;makeBody=()=>{throw Error('Сбой')};try{suggest('Форум')}catch{}finally{makeBody=fn};active().messages.length+' / '+$('toast').textContent`,'3 / Ошибка подготовки текста')
check("07b","Сбой повтора",`makeBody=()=>{throw Error("Сбой")};$('toast').textContent="";try{regenerateLast(1)}finally{makeBody=fn};$('toast').textContent`,"Ошибка подготовки текста")
check('08','Выпуск до решения',"setRole('admin');changeStatus(x.id,'Выпущен');x.status",'На проверке')
check('09','Возврат автору',"changeStatus(x.id,'На доработке');itemMessage(x).status",'На доработке')
check('10','Правка и выпуск',"setRole('cm');editBody(1,'Начало в 13:00');submitReview(1);setRole('admin');changeStatus(x.id,'Утверждён');changeStatus(x.id,'Выпущен');x.status+' / '+itemMessage(x).body",'Выпущен / Начало в 13:00')
answers=['Тест','a@@b.ru']
check('11','Адрес a@@b.ru',"addUser();state.users.length",3)
run("state.users=state.users.filter(u=>u.email!=='a@@b.ru')")
answers=['Тест','a@b.ru','Тест','A@B.RU']
check('12','Добавление и дубль',"addUser();addUser();state.users.filter(u=>u.email.toLowerCase()==='a@b.ru').length",1)
check('13','Удаление записи',"deleteUser(state.users.find(u=>u.email==='a@b.ru').id);state.users.some(u=>u.email==='a@b.ru')?'Осталась':'Удалена'",'Удалена')
check('14','Нет активных',"toggleUser('anna');toggleUser('mark');setRole('cm');role+' / '+managers().length",'admin / 0')
process.exitCode=fail?1:0
