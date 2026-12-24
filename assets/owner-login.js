(() => {
  'use strict';
  const form=document.querySelector('#owner-signin');
  if(!form)return;
  const get=id=>document.getElementById(id);
  const base=document.querySelector('meta[name="orgculture-cms-api"]').content;
  const input=get('owner-email'), code=get('owner-code'), button=get('owner-continue'), note=get('owner-note');
  let challenge='',busy=false;
  function reset(){
    challenge=''; input.readOnly=false;
    code.value=''; code.disabled=true;
    get('owner-step').hidden=true;get('owner-change').hidden=true;
    button.textContent='Получить код';note.textContent='';input.focus();
  }
  get('owner-change').addEventListener('click',()=>{if(!busy)reset()});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(busy)return;
    const confirming=!!challenge;
    busy=button.disabled=true;
    note.textContent=confirming?'Проверяем код…':'Отправляем письмо…';
    try{
      const data=confirming?{challenge,code:code.value.trim()}:{email:input.value.trim()};
      const res=await fetch(base+'?r=cms.owner.'+(confirming?'confirm':'request'),{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
        redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(24000)
      });
      const value=await res.json();
      if(!res.ok){
        if(confirming){code.value='';code.focus()}
        note.textContent=res.status===429?'Слишком много попыток. Подождите минуту и попробуйте снова.':value.message||'Сервис входа временно недоступен. Попробуйте позже.';
        return;
      }
      if(!confirming&&value.challenge){
        challenge=value.challenge;
        input.readOnly=true;
        get('owner-step').hidden=get('owner-change').hidden=code.disabled=false;
        button.textContent='Войти';code.focus();
        note.textContent='Если почта указана верно, код придёт в письме. Он действует 10 минут.';
        return;
      }
      if(!confirming||!value.token||value.staff?.role!=='owner')throw Error();
      sessionStorage.removeItem('ok_admin');
      sessionStorage.setItem('orgculture-cms-session-v1',value.token);
      code.value='';challenge='';note.textContent='Вход выполнен.';
      location.reload();
    }catch{note.textContent='Не удалось подтвердить вход. Проверьте соединение и попробуйте ещё раз.';}
    finally{busy=button.disabled=false;}
  });
})();
