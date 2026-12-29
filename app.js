'use strict';

const main = document.querySelector('#main');
const STORAGE_KEY = 'biorazbor.v1';
const freshState = () => ({studied:{}, exams:{}, last:'', model:[45,45,10,10]});
let state = freshState();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved === 'object') state = {...state, ...saved};
} catch { /* The course still works with storage disabled. */ }

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  updateProgress();
}
const escape = value => String(value).replace(/[&<>"']/g, ch =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const lessonHash = (lesson, index=0) => '#lesson/' + lesson.id + '/' + (index + 1);
const studiedKey = (lesson, index) => lesson.id + '/' + index;
const lessonDone = lesson => lesson.tasks.every((_, index) => state.studied[studiedKey(lesson,index)]);
const completedCount = () => lessons.filter(lessonDone).length;
const examData = {original:{title:'Разбор варианта 2', tasks:testOriginal}, practice:{title:'Новый вариант', tasks:testPractice}};
const letters = 'АБВГДЕЖЗИКЛМН';

function updateProgress() {
  document.querySelector('#top-progress').textContent =
    completedCount() + ' из ' + lessons.length + ' уроков';
}
function setNav(key) {
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === key) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
function setPage(html, focus, section) {
  main.innerHTML = html;
  if (section) document.getElementById(section)?.scrollIntoView();
  else window.scrollTo(0,0);
  if (focus) main.querySelector('h1')?.focus({preventScroll:true});
}
function home(focus, roadmap) {
  setNav('home');
  const next = lessons.find(lesson => !lessonDone(lesson)) || lessons[0];
  const cards = lessons.map(lesson => {
    const seen = lesson.tasks.filter((_,i) => state.studied[studiedKey(lesson,i)]).length;
    const first = lesson.tasks.findIndex((_,i) => !state.studied[studiedKey(lesson,i)]);
    return '<a class="course-card" href="' + lessonHash(lesson, Math.max(first,0)) +
      '"><span class="tile-tag ' + lesson.theme + '">' + lesson.icon + '</span><h3>' +
      escape(lesson.title) + '</h3><p>' + escape(lesson.desc) + '</p><span>' +
      (seen===lesson.tasks.length ? 'Пройдено' : seen ? seen+' из '+lesson.tasks.length+' заданий' : lesson.tasks.length+(lesson.tasks.length===5||lesson.tasks.length===7?' заданий':' задания')) +
      '</span></a>';
  }).join('');
  setPage('<section class="hero"><div class="hero-copy"><p class="eyebrow">Интерактивный урок по биологии</p>' +
    '<h1 tabindex="-1">Вид и<br>популяция</h1><p>Разберись с нуля на живых примерах. Решай задания по ходу урока и сразу проверяй себя.</p>' +
    '<a class="button light" href="' + escape(state.last || lessonHash(next)) + '">' +
    (state.last ? 'Продолжить изучение' : 'Начать с нуля') + '</a></div>' +
    '<figure class="hero-visual"><img src="lakes.webp" width="1100" height="880" alt="Два лесных водоёма, между которыми проходит полоса леса" fetchpriority="high">' +
    '<figcaption>Сколько популяций в двух озёрах?</figcaption></figure></section>' +
    '<section class="roadmap" id="roadmap"><div class="section-head"><div><h2>План изучения</h2>' +
    '<p>Шесть уроков с примерами и задачами.</p></div><span class="progress-tag">' +
    completedCount() + ' из 6 пройдено</span></div><div class="course-grid">' + cards + '</div></section>' +
    '<section class="continue-card"><div><h3>Готов к самостоятельной работе?</h3>' +
    '<p>Девять заданий из твоего варианта и ещё девять новых.</p></div><a class="button secondary" href="#exam">Открыть проверочную</a></section>',
    focus, roadmap ? 'roadmap' : '');
}
function toc(selected) {
  return '<aside class="toc" aria-label="Темы курса"><p>Уроки курса</p><ol>' +
    lessons.map(lesson => '<li><a href="'+lessonHash(lesson)+'"'+(selected===lesson?' aria-current="page"':'')+'><span aria-hidden="true">'+
    (lessonDone(lesson)?'✓':lesson.icon)+'</span>'+escape(lesson.title)+'</a></li>').join('') + '</ol></aside>';
}
function study(lesson, index, focus) {
  setNav('home');
  const lessonIndex = lessons.indexOf(lesson);
  const title = '<header class="lesson-head"><p class="crumb"><a href="#roadmap">Уроки</a> / Урок '+(lessonIndex+1)+' из 6</p>' +
    '<h1 tabindex="-1">' + escape(lesson.title) + '</h1>';
  if (index >= lesson.tasks.length) {
    const next = lessons[lessonIndex + 1];
    const pending = lesson.tasks.findIndex((_,i)=>!state.studied[studiedKey(lesson,i)]);
    const done = pending < 0;
    state.last = done ? (next ? lessonHash(next) : '#exam') : lessonHash(lesson,pending);
    save();
    setPage('<div class="book-grid">'+toc(lesson)+'<div class="lesson-main">'+title+'</header>'+
      '<section class="lesson-end"><h2>'+(done?'Урок пройден':'Есть задания для повторения')+'</h2><p>'+
      (done?'Ты разобрал все задания этой темы.':'Вернись к непройденным шагам или продолжай с новой темой.')+'</p>'+
      '<div class="actions">'+(!done?'<a class="button secondary" href="'+lessonHash(lesson,pending)+'">К заданиям</a>':'')+
      '<a class="button primary" href="'+(next?lessonHash(next):'#exam')+'">'+
      (next?'Следующий урок':'К проверочной')+'</a></div></section></div></div>',focus);
    return;
  }
  state.last=lessonHash(lesson,index);
  save();
  const task = lesson.tasks[index];
  const steps = lesson.tasks.map((item,i) => '<a class="step'+(state.studied[studiedKey(lesson,i)]?' done':'')+
    '" href="'+lessonHash(lesson,i)+'" aria-label="'+escape('Шаг '+(i+1)+'. '+item.title)+
    '"'+(i===index?' aria-current="step"':'')+'>'+(i+1)+'</a>').join('');
  setPage('<div class="book-grid">'+toc(lesson)+'<div class="lesson-main">'+title+
    '<nav aria-label="Шаги урока" class="steps">'+steps+'</nav></header>'+
    panel(task) + '<div class="step-bottom">'+
    (index>0?'<a class="button quiet" href="'+lessonHash(lesson,index-1)+'">Предыдущий шаг</a>':'<a class="button quiet" href="#roadmap">К плану</a>')+
    '<a class="button secondary" href="'+lessonHash(lesson,index+1)+'">'+(index+1===lesson.tasks.length?'К итогу урока':'Следующий шаг')+'</a></div></div></div>', focus);
  bindActivity(task, {lesson,index});
}

function lakeDiagram() {
  const groups = [['Озеро А','Окунь','Карась','Щука','Плотва'],['Озеро Б','Окунь','Щука','Судак','Лещ','Плотва']];
  return '<div class="lakes">'+groups.map(([name,...fish])=>'<div class="lake"><strong>'+name+
    '</strong><div class="fish-items">'+fish.map(f=>'<span>'+f+'</span>').join('')+'</div></div>').join('')+'</div>';
}
const measureLabels = ['Родилось','Погибло','Прибыло','Ушло'];
function controls() {
  return '<div class="model-grid">'+measureLabels.map((label,i)=>
    '<div class="model-control"><label for="flow'+i+'">'+label+'</label><output aria-hidden="true" id="meter'+i+'">'+state.model[i]+
    '</output><input type="range" min="0" max="100" step="1" id="flow'+i+'" name="flow'+i+
    '" value="'+state.model[i]+'"></div>').join('')+'</div><div class="model-output">'+
    ['Естественный прирост','Миграционный баланс','Общее изменение'].map((name,i)=>
      '<div class="model-result">'+name+' <output id="balance'+i+'">0</output></div>').join('')+
    '</div><div class="model-bars" aria-hidden="true"><div class="bar-line"><span>Было</span><div class="track"><i style="width:50%"></i></div></div>'+
    '<div class="bar-line"><span>Стало</span><div class="track"><i id="after-bar" class="after"></i></div></div></div>'+
    '<p id="after-total" class="deck"></p>';
}
function formFields(task) {
  switch(task.type) {
  case 'pick':
  case 'multi':
    return '<div class="options">'+task.options.map((option,i)=>
      '<label class="option" data-option="'+i+'"><input type="'+(task.type==='pick'?'radio':'checkbox')+
      '" name="answer" value="'+i+'"><span>'+escape(option)+'</span></label>').join('')+'</div>';
  case 'match':
    return '<div class="matches">'+task.pairs.map(([item],i)=>
      '<label class="match"><span>'+escape(item)+'</span><select name="match'+i+'" required>'+
      '<option value="">Выбери категорию</option>'+task.bins.map((bin,j)=>
      '<option value="'+j+'">'+escape(bin)+'</option>').join('')+'</select></label>').join('')+'</div>';
  case 'number':
    return (task.diagram==='lakes'?lakeDiagram():'') + '<div class="fields">'+task.fields.map((field,i)=>
      '<label class="field"><span>'+escape(field)+'</span><input type="text" name="num'+i+
      '" inputmode="decimal" autocomplete="off" placeholder="Число" required></label>').join('')+'</div>';
  case 'write':
    return '<label><span class="crumb">Твой ответ</span><textarea name="copy" placeholder="Напиши своими словами" required></textarea></label>';
  case 'model':
    return controls();
  }
}
function panel(task, examKind='') {
  return '<section class="panel activity"><h2 id="activity-title">'+escape(task.title)+'</h2>'+
    (task.learn?'<p class="learn">'+escape(task.learn)+'</p>':'')+
    '<form aria-labelledby="activity-title" id="activity"><p class="prompt">'+escape(task.prompt)+'</p>'+
    formFields(task)+'<div class="actions"><button type="submit" class="button primary" id="check">'+
    (task.type==='write'?'Сравнить с образцом':'Проверить')+'</button>'+
    (!examKind&&task.type!=='write'?'<button type="button" class="button quiet" id="reveal">Показать разбор</button>':'')+
    '</div><div id="feedback" aria-live="polite"></div></form></section>';
}
const integer = value => String(value).trim()==='' ? NaN : Number(String(value).trim().replace('−','-').replace(',','.'));
function compare(task, form) {
  const fd = new FormData(form);
  if(task.type==='pick' || task.type==='multi') {
    const selections = fd.getAll('answer').map(Number);
    const correct = Array.isArray(task.answer)?task.answer:[task.answer];
    return {valid:selections.length>0, ok:selections.length===correct.length && correct.every(i=>selections.includes(i)), selections};
  }
  if(task.type==='match') {
    const selections = task.pairs.map((_,i)=>integer(fd.get('match'+i)));
    return {valid:selections.every(Number.isFinite), ok:task.pairs.every(([,bin],i)=>bin===selections[i]), selections};
  }
  if(task.type==='number') {
    const selections = task.fields.map((_,i)=>integer(fd.get('num'+i)));
    return {valid:selections.every(Number.isFinite), ok:task.answer.every((n,i)=>n===selections[i]), selections};
  }
  if(task.type==='write') {
    const written = String(fd.get('copy')||'').trim();
    return {valid:written.length>0, ok:null, selections:[written]};
  }
  const numbers = modelValues(form);
  return {valid:true,ok:numbers[0]>numbers[1] && numbers[0]-numbers[1]+numbers[2]-numbers[3]===0,selections:numbers};
}
function modelValues(form) {
  return measureLabels.map((_,i)=>Number(form.elements.namedItem('flow'+i).value));
}
function updateModel(form) {
  const values=modelValues(form);
  values.forEach((value,i)=>document.getElementById('meter'+i).value=value);
  const natural=values[0]-values[1], migration=values[2]-values[3], change=natural+migration;
  const format=n=>n>0?'+'+n:String(n).replace('-','−');
  [natural,migration,change].forEach((value,i)=>document.getElementById('balance'+i).value=format(value));
  document.getElementById('after-total').textContent='Было 200 особей. Стало '+(200+change)+'.';
  document.getElementById('after-bar').style.width=((200+change)/4)+'%';
  state.model=values;
  save();
}
function answerText(task) {
  if(task.type==='match') return task.pairs.map(([item,bin])=>item+' — '+task.bins[bin]).join('. ')+'.';
  if(task.type==='number') return task.fields.map((field,i)=>field+' — '+String(task.answer[i]).replace('.' ,',')).join('; ')+'.';
  if(task.type==='multi') return task.answer.map(i=>letters[i]+'. '+task.options[i]).join('. ')+'.';
  if(task.type==='pick') return letters[task.answer]+'. '+task.options[task.answer]+'.';
  return '';
}
function highlight(task, form, response, reveal) {
  form.querySelectorAll('.option,.match').forEach(e=>e.classList.remove('correct','incorrect'));
  if(task.type==='match') {
    const rows=form.querySelectorAll('.match');
    task.pairs.forEach(([,bin],i)=>{
      if(reveal || response.selections[i]===bin) rows[i].classList.add('correct');
      else rows[i].classList.add('incorrect');
      if(reveal) rows[i].querySelector('select').value=bin;
    });
  }
  if(task.type==='pick'||task.type==='multi') {
    const correct=Array.isArray(task.answer)?task.answer:[task.answer];
    form.querySelectorAll('.option').forEach((row,i)=>{
      row.classList.toggle('correct',correct.includes(i));
      row.classList.toggle('incorrect',!reveal && response.selections.includes(i) && !correct.includes(i));
    });
  }
}
function bindActivity(task, context) {
  const form=document.querySelector('#activity'), feedback=document.querySelector('#feedback');
  const check=document.querySelector('#check');
  const takingExam=Boolean(context.exam);
  if(task.type==='model') {
    form.addEventListener('input',()=>updateModel(form));
    updateModel(form);
  }
  function mark() {
    if(context.lesson) {
      state.studied[studiedKey(context.lesson,context.index)]=true;
      document.querySelector('.step[aria-current]')?.classList.add('done');
    }
    save();
  }
  function present(response, reveal=false) {
    const correct = response.ok===true;
    highlight(task,form,response,reveal);
    if(task.type==='write') {
      feedback.innerHTML='<div class="feedback"><strong>Образец ответа</strong><p>'+escape(task.example)+
        '</p><div class="checklist">'+task.checklist.map(x=>'<label><input type="checkbox" class="self-check">'+escape(x)+'</label>').join('')+
        '</div><button type="button" class="button secondary" id="finish-write">Оценить свой ответ</button></div>';
      feedback.querySelector('#finish-write').addEventListener('click',()=>{
        const controls=[...feedback.querySelectorAll('.self-check')];
        if(takingExam) recordExam(context, {...response, ok:controls.every(c=>c.checked), self:true});
        mark();
        const section=feedback.querySelector('.checklist');
        section.insertAdjacentHTML('afterend','<p>Самооценка сохранена.</p>');
        controls.forEach(c=>c.disabled=true);
        feedback.querySelector('#finish-write').disabled=true;
        if(takingExam) { check.disabled=true; form.elements.namedItem('copy').readOnly=true; }
      });
      return;
    }
    const good=correct||reveal;
    feedback.innerHTML='<div class="feedback'+(good?'':' error')+'"><strong>'+
      (reveal?'Разбор':correct?'Верно':'Пока не совпало')+'</strong><p>'+
      (reveal && answerText(task)?escape(answerText(task))+' ':'')+
      escape(good||takingExam ? task.explain : 'Попробуй ещё раз. Можно открыть разбор.')+'</p></div>';
    if(good) mark();
    if(takingExam) {
      recordExam(context,response);
      check.disabled=true;
      form.querySelectorAll('input, select, textarea').forEach(el=>el.disabled=true);
    }
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const response=compare(task,form);
    if(!response.valid) {
      feedback.innerHTML='<div class="feedback error">Заполни ответ, чтобы проверить его.</div>';
      return;
    }
    present(response);
  });
  document.querySelector('#reveal')?.addEventListener('click',()=>present(compare(task,form),true));
  const existing=takingExam && state.exams[context.exam]?.[context.index];
  if(existing) {
    const selections=existing.selections;
    if(task.type==='match') selections.forEach((value,i)=>form.elements.namedItem('match'+i).value=value);
    if(task.type==='number') selections.forEach((value,i)=>form.elements.namedItem('num'+i).value=value);
    if(task.type==='pick'||task.type==='multi') form.querySelectorAll('[name="answer"]').forEach(el=>el.checked=selections.includes(Number(el.value)));
    if(task.type==='write') {
      form.elements.namedItem('copy').value=selections[0];
      feedback.innerHTML='<div class="feedback"><strong>Ответ сохранён</strong><p>'+escape(task.example)+'</p></div>';
      check.disabled=true;
      form.elements.namedItem('copy').readOnly=true;
    } else present(existing);
  }
}
function freeLab(focus) {
  setNav('lab');
  setPage('<div class="standalone"><p class="crumb"><a href="#roadmap">Уроки</a> / Лаборатория</p>'+
    '<h1 tabindex="-1">Лаборатория популяций</h1><p class="deck">Начальная численность — 200 особей. Двигай регуляторы и смотри, из чего складывается её изменение.</p>'+
    '<section class="panel"><form id="free-model" aria-label="Модель численности">'+controls()+
    '<div class="actions"><button type="button" class="button secondary" id="model-reset">Сбросить параметры</button>'+
    '<a class="button primary" href="'+lessonHash(lessons[5],4)+'">Решить задачу с моделью</a></div></form></section></div>', focus);
  const form=document.querySelector('#free-model');
  form.addEventListener('input',()=>updateModel(form));
  document.querySelector('#model-reset').addEventListener('click',()=>{
    [45,45,10,10].forEach((value,i)=>form.elements.namedItem('flow'+i).value=value);
    updateModel(form);
  });
  updateModel(form);
}

function examHome(focus) {
  setNav('exam');
  setPage('<div class="standalone"><p class="crumb"><a href="#roadmap">Уроки</a> / Проверочная</p><h1 tabindex="-1">Проверь себя</h1>'+
    '<p class="deck">Потренируйся на знакомых заданиях или выбери новый вариант. В каждом по девять вопросов.</p>'+
    '<div class="test-choices">'+Object.entries(examData).map(([key,data])=>{
      const n=Object.keys(state.exams[key]||{}).length;
      const complete=n>=data.tasks.length;
      const target=complete?'result':data.tasks.findIndex((_,i)=>!state.exams[key]?.[i])+1;
      return '<section class="test-choice"><h2>'+data.title+'</h2><p>'+
        (key==='original'?'Те же типы заданий, примеры и ловушки из твоего листка.':'Другие организмы и числа. Проверяет, сможешь ли применить те же правила.')+
        '</p><a class="button primary" href="#exam/'+key+'/'+target+'">'+(complete?'Результат':n?'Продолжить':'Начать')+'</a></section>';
    }).join('')+'</div></div>',focus);
}
function recordExam(context,response) {
  state.exams[context.exam] ??= {};
  state.exams[context.exam][context.index]=response;
  save();
  const bar=document.querySelector('.exam-line progress');
  if(bar) bar.value=Object.keys(state.exams[context.exam]).length;
  const next=document.querySelector('#exam-next');
  if(next) {
    next.hidden=false;
    next.removeAttribute('aria-disabled');
  }
}
function examStep(key, index, focus) {
  setNav('exam');
  const {title,tasks}=examData[key];
  const task = tasks[index];
  const count=Object.keys(state.exams[key]||{}).length;
  const next=index+1===tasks.length?'result':index+2;
  setPage('<div class="standalone"><p class="crumb"><a href="#exam">Проверочная</a> / '+escape(title)+'</p>'+
    '<h1 tabindex="-1">'+escape(title)+'</h1><div class="exam-line"><span>Задание '+(index+1)+' из '+tasks.length+
    '</span><progress aria-label="Ответы в проверочной" value="'+count+'" max="'+tasks.length+'"></progress></div>'+
    panel(task,key)+'<div class="step-bottom">'+(index>0?'<a class="button quiet" href="#exam/'+key+'/'+index+'">Предыдущее</a>':'<a class="button quiet" href="#exam">К выбору варианта</a>')+
    '<a class="button primary" id="exam-next" href="#exam/'+key+'/'+next+'"'+
    (state.exams[key]?.[index]?'':' hidden aria-disabled="true"')+'>'+(next==='result'?'К результату':'Следующее задание')+'</a></div></div>',focus);
  bindActivity(task,{exam:key,index});
}
function examResult(key,focus) {
  setNav('exam');
  const tasks=examData[key].tasks, answers=state.exams[key]||{};
  const pending=tasks.findIndex((_,i)=>!answers[i]);
  if(pending>=0) {
    location.replace('#exam/'+key+'/'+(pending+1));
    return;
  }
  const score=tasks.filter((_,i)=>answers[i]?.ok).length;
  setPage('<div class="standalone"><p class="crumb"><a href="#exam">Проверочная</a> / Результат</p>'+
    '<h1 tabindex="-1">'+score+' из '+tasks.length+'</h1><p class="deck">Задания со свободным ответом учитывают твою самооценку.</p>'+
    '<section class="panel"><h2>Разбор ответов</h2><ol class="result-list">'+tasks.map((task,i)=>
      '<li><details><summary><span class="'+(answers[i].ok?'good-text':'bad-text')+'">'+
      (answers[i].ok?'Верно':'Повторить')+'</span> · '+(i+1)+'. '+escape(task.title)+'</summary><p>'+
      escape(task.example || (answerText(task)+' '+task.explain))+'</p></details></li>').join('')+
    '</ol><div class="actions"><button class="button secondary" id="retry">Пройти заново</button>'+
    '<a class="button primary" href="#exam">Выбрать другой вариант</a></div></section></div>',focus);
  document.querySelector('#retry').addEventListener('click',()=>{
    delete state.exams[key];
    save();
    location.hash='#exam/'+key+'/1';
  });
}

function render(focus=true) {
  const [route,key,step]=location.hash.slice(1).split('/');
  updateProgress();
  if (route==='lesson') {
    const lesson=lessons.find(item=>item.id===key);
    if(lesson) {
      const index=Math.max(0,Math.min(lesson.tasks.length,Math.floor(Number(step)||1)-1));
      return study(lesson,index,focus);
    }
  }
  if (route==='lab') return freeLab(focus);
  if (route==='exam') {
    if(Object.hasOwn(examData,key)) {
      if(step==='result') return examResult(key,focus);
      const index=Math.max(0,Math.min(examData[key].tasks.length-1,Math.floor(Number(step)||1)-1));
      return examStep(key,index,focus);
    }
    return examHome(focus);
  }
  home(focus,route==='roadmap');
}
window.addEventListener('hashchange',()=>render());
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
render(false);
