/* Local, per-profile counts only. Never record text, values, IDs of objects or URLs. */
(() => {
  'use strict';
  const labels={home:'Сегодня',calendar:'Афиша',orders:'Заказы',crm:'CRM',record:'Карточки',
    task:'Задачи',deals:'Сделки',team:'Команда',admin:'Админка',leads:'Заявки',
    clients:'Кабинеты',new:'Счета',stats:'Статистика',pdlog:'Журнал ПДн',media:'Медиатека',
    content:'Материалы',settings:'Настройки сайта',staff:'Сотрудники',overview:'Обзор заказов'};
  const names={pointer:'Нажатия',keyboard:'С клавиатуры',view:'Переходы'};
  const day=date=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(date);
  let current='',prefix='',memory={},persistent=true;
  function read(){
    if(persistent)try{return JSON.parse(localStorage.getItem(prefix)||'{}');}catch{persistent=false;}
    return memory;
  }
  function save(data){
    memory=data;
    if(persistent)try{localStorage.setItem(prefix,JSON.stringify(data));}catch{persistent=false;}
  }
  function note(kind){
    if(!current||!prefix)return;
    const data=read(),today=day(Date.now());
    for(const d of Object.keys(data))if(d<day(Date.now()-29*86400000))delete data[d];
    const byDay=data[today]??={},totals=byDay[current]??={pointer:0,keyboard:0,view:0};
    totals[kind]++;save(data);
  }
  document.addEventListener('click',e=>{
    if(e.isTrusted && e.target.closest('a,button,summary,input[type=checkbox],input[type=radio]'))note(e.detail===0?'keyboard':'pointer');
  },true);
  window.deskTouches={
    use(id){prefix=id?'ok-desk-counts-v1:'+id:'';current='';memory={};},
    open(key){current=Object.hasOwn(labels,key)?key:'';note('view');},
    clear(){save({});},
    report(days){
      const data=read(),rows=[];
      const start=day(Date.now()-(days-1)*86400000);
      for(const [key,label] of Object.entries(labels)){
        const values={label,pointer:0,keyboard:0,view:0};
        for(const [d,areas] of Object.entries(data)){
          if(d<start||!areas[key])continue;
          for(const k of Object.keys(names))values[k]+=Number(areas[key][k])||0;
        }
        if(values.pointer+values.keyboard+values.view)rows.push(values);
      }
      return {names,persistent,rows:rows.sort((a,b)=>(b.pointer+b.keyboard+b.view)-(a.pointer+a.keyboard+a.view))};
    }
  };
})();
