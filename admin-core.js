const SB='https://cpaevaypyplwcdjrfzpj.supabase.co';
const KEY='sb_publishable_XgpZnxkWQTSSwPaP6ClKPw_YzV2r5Z-';
let TOKEN='',UID='',EMAIL='';
const $=function(id){return document.getElementById(id)};
function toast(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:26px;background:#1C1033;border:1px solid rgba(0,240,255,.4);color:#EDEBF2;font:12.5px \'Exo 2\';padding:12px 18px;border-radius:12px;z-index:120;box-shadow:0 8px 30px rgba(0,0,0,.5),0 0 18px rgba(0,240,255,.2)';document.body.appendChild(d);setTimeout(function(){d.remove()},3600)}
async function api(path,method,body){
  const o={method:method||'GET',headers:{'apikey':KEY,'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json','Prefer':'return=representation'}};
  if(body)o.body=JSON.stringify(body);
  const r=await fetch(SB+path,o);
  const j=await r.json().catch(function(){return r.ok?[]:{message:'ошибка '+r.status}});
  if(!r.ok)throw new Error((j&&j.message)||('ошибка '+r.status));
  return j;
}

function escH(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function attH(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}
/* ===== фирменные модалки (кабинетный стиль) ===== */
function askConfirm(title,html,opts){
  opts=opts||{};
  return new Promise(function(res){
    const m=document.createElement('div');m.className='amask';
    const box=document.createElement('div');box.className='amod';
    box.innerHTML='<h3>'+attH(title||'Подтверждение')+'</h3><p>'+html+'</p>'
      +(opts.phrase?'<label>'+attH(opts.phrase.label||'Для подтверждения введи слово «'+opts.phrase.word+'»')+'</label><input id="am-phrase" autocomplete="off">':'');
    const arow=document.createElement('div');arow.className='arow';
    const ok=document.createElement('button');ok.className='btn '+(opts.danger?'danger':'gold');ok.textContent=opts.ok||'ПОДТВЕРДИТЬ';
    const no=document.createElement('button');no.className='btn mute';no.textContent='ОТМЕНА';
    arow.appendChild(ok);arow.appendChild(no);box.appendChild(arow);m.appendChild(box);document.body.appendChild(m);
    const done=function(v){m.remove();document.removeEventListener('keydown',esc);res(v)};
    const esc=function(e){if(e.key==='Escape')done(false)};
    document.addEventListener('keydown',esc);
    m.addEventListener('click',function(e){if(e.target===m)done(false)});
    no.onclick=function(){done(false)};
    ok.onclick=function(){
      if(opts.phrase){const v=(box.querySelector('#am-phrase')||{}).value||'';
        if(v.trim()!==opts.phrase.word){toast('Подтверждение не принято: нужно ввести слово «'+opts.phrase.word+'»');return}}
      done(true);
    };
    if(opts.phrase)setTimeout(function(){const i=box.querySelector('#am-phrase');if(i)i.focus()},50);
  });
}
function askPrompt(title,label,def,note){
  return new Promise(function(res){
    const m=document.createElement('div');m.className='amask';
    const box=document.createElement('div');box.className='amod';
    box.innerHTML='<h3>'+attH(title||'Ввод')+'</h3>'
      +(label?'<label>'+attH(label)+'</label>':'')+'<input id="am-val" autocomplete="off">'
      +(note?'<div class="sp">'+attH(note)+'</div>':'')
      +'<div class="arow"><button class="btn gold" id="am-ok">OK</button><button class="btn mute" id="am-no">ОТМЕНА</button></div>';
    m.appendChild(box);document.body.appendChild(m);
    const inp=box.querySelector('#am-val');inp.value=def||'';
    const done=function(v){m.remove();document.removeEventListener('keydown',esc);res(v)};
    const esc=function(e){if(e.key==='Escape')done(null)};
    document.addEventListener('keydown',esc);
    m.addEventListener('click',function(e){if(e.target===m)done(null)});
    box.querySelector('#am-ok').onclick=function(){done(inp.value)};
    box.querySelector('#am-no').onclick=function(){done(null)};
    inp.addEventListener('keydown',function(e){if(e.key==='Enter')done(inp.value)});
    setTimeout(function(){inp.focus();inp.select()},50);
  });
}
function askEdit(title,fields){
  return new Promise(function(res){
    const m=document.createElement('div');m.className='amask';
    const box=document.createElement('div');box.className='amod';
    let h='<h3>'+attH(title||'Редактирование')+'</h3>';
    fields.forEach(function(f){
      h+='<label>'+attH(f.label)+'</label>';
      if(f.type==='select'){h+='<select data-f="'+f.k+'">'+f.opts.map(function(o){return '<option value="'+attH(o[0])+'"'+((f.value===o[0])?' selected':'')+'>'+attH(o[1])+'</option>'}).join('')+'</select>';}
      else if(f.type==='textarea'){h+='<textarea data-f="'+f.k+'" rows="4" style="resize:vertical">'+attH(f.value||'')+'</textarea>';}
      else h+='<input data-f="'+f.k+'" type="'+(f.type||'text')+'" value="'+attH(f.value==null?'':f.value)+'" autocomplete="off">';
    });
    h+='<div class="arow"><button class="btn gold" id="am-ok">СОХРАНИТЬ</button><button class="btn mute" id="am-no">ОТМЕНА</button></div>';
    box.innerHTML=h;m.appendChild(box);document.body.appendChild(m);
    const done=function(v){m.remove();document.removeEventListener('keydown',esc);res(v)};
    const esc=function(e){if(e.key==='Escape')done(null)};
    document.addEventListener('keydown',esc);
    m.addEventListener('click',function(e){if(e.target===m)done(null)});
    box.querySelector('#am-ok').onclick=function(){
      const out={};let changed=false;
      fields.forEach(function(f){
        const el=box.querySelector('[data-f="'+f.k+'"]');let v=el.value;
        if(f.type==='number'){const p=parseInt(v,10);if(isNaN(p))v=null;else v=p}
        else{v=v.trim();if(v==='')v=null}
        const was=(f.value==null)?null:(f.type==='number'?(parseInt(f.value,10)||null):f.value);
        if(JSON.stringify(v)!==JSON.stringify(was)){out[f.k]=v;changed=true}
      });
      done(changed?out:{});
    };
    box.querySelector('#am-no').onclick=function(){done(null)};
    setTimeout(function(){const first=box.querySelector('input,select,textarea');if(first)first.focus()},50);
  });
}
async function fetchAll(base){
  let out=[],off=0;
  while(true){
    const part=await api(base+(base.indexOf('?')>=0?'&':'?')+'limit=1000&offset='+off);
    if(!Array.isArray(part)||!part.length)break;
    out=out.concat(part);
    if(part.length<1000)break;
    off+=1000;
  }
  return out;
}
function saveS(j,email){localStorage.setItem('geo_lab_admin_auth',JSON.stringify({email:email,uid:j.user.id,token:j.access_token,at:Date.now()}))}
function loadS(){try{return JSON.parse(localStorage.getItem('geo_lab_admin_auth')||'null')}catch(_){return null}}
function fmt(n){return n>0?Number(n).toLocaleString('ru-RU')+' ₽':'—'}
function dt(s){return (s||'').slice(0,10).split('-').reverse().join('.')}
async function login(){
  const em=$('au-email').value.trim().toLowerCase(),pw=$('au-pass').value;
  if(!em||!pw){$('au-err').textContent='Введи email и пароль.';return}
  try{
    const r=await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{'apikey':KEY,'Content-Type':'application/json'},body:JSON.stringify({email:em,password:pw})});
    const j=await r.json().catch(function(){return {}});
    if(r.ok&&j.access_token){TOKEN=j.access_token;UID=(j.user||{}).id;EMAIL=(j.user||{}).email||em;saveS(j,EMAIL);start();return}
    const d=(j.error_description||j.msg||'')+'';
    $('au-err').textContent=/Invalid login/i.test(d)?'Неверный email или пароль.':(d||'Не удалось войти ('+r.status+').');
  }catch(e){$('au-err').textContent='Нет связи с базой. Проверь интернет.'}
}
function logout(){localStorage.removeItem('geo_lab_admin_auth');TOKEN='';UID='';EMAIL='';$('dash').classList.add('hide');$('f-auth').classList.remove('hide')}
async function isAdmin(){try{const a=await api('/rest/v1/admins?user_id=eq.'+UID);return a&&a.length>0}catch(e){return false}}
async function start(){
  $('f-auth').classList.add('hide');
  const ok=await isAdmin();
  if(!ok){$('f-auth').classList.remove('hide');$('au-err').textContent='Нет доступа: аккаунт не в списке admins. Добавь свой email через SQL (см. README).';return}
  $('dash').classList.remove('hide');
  $('who').textContent=EMAIL;
  await Promise.all([renderDash(),renderWarm(),renderOrders(),renderDigital(),renderClients(),renderUsers(),renderReports(),renderGeo()]);try{await renderRadar()}catch(e){}
}
async function renderDash(){
  try{
    const LIVE=['confirmed','work','ready','done','Подтверждён','Подтверждено','Выполняется','Готово','Завершён'];
    const lo=await api('/rest/v1/lab_orders?select=amount,status,created_at');
    const dg=await api('/rest/v1/digital_orders?select=amount,status,created_at');
    const pr=await api('/rest/v1/lab_profiles?select=id,brand');
    let app=[];try{app=await api('/rest/v1/app_orders?select=t,has_contact')}catch(e){}
    const appN=app.length,appNoc=app.filter(function(o){return !o.has_contact}).length;
    const paidD=dg.filter(function(o){return o.status==='confirmed'});
    const revL=lo.filter(function(o){return LIVE.includes(o.status)}).reduce(function(a,o){return a+(+o.amount||0)},0);
    const revD=paidD.reduce(function(a,o){return a+(+o.amount||0)},0);
    let rad=[];try{rad=await api('/rest/v1/radar_clients?select=status,active_until')}catch(e){}
    const todayIso=new Date().toISOString().slice(0,10);
    const radN=rad.filter(function(r){return r.status==='active'&&(!r.active_until||r.active_until>=todayIso)}).length;
    const d7=new Date(Date.now()-7*86400000).toISOString();
    const new7=lo.filter(function(o){return (o.created_at||'')>d7}).length+dg.filter(function(o){return (o.created_at||'')>d7}).length+app.filter(function(o){return (o.t||'')>d7}).length;
    const cards=[
      ['ВЫРУЧКА · УСЛУГИ',fmt(revL),'подтверждённые заявки'],
      ['ВЫРУЧКА · ЦИФРОВЫЕ',fmt(revD)+' · '+paidD.length+' шт.','подтверждённые покупки'],
      ['ЗАЯВКИ · ПРИЛОЖЕНИЯ',String(appN)+' · без контактов '+String(appNoc),'app_orders · все приложения'],
      ['ЗАЯВКИ ЗА 7 ДНЕЙ',String(new7),'услуги + цифровые + приложения'],
      ['АНКЕТ ЗАПОЛНЕНО',String(pr.filter(function(p){return p.brand}).length),'из '+pr.length+' записей'],
      ['РАДАР · АКТИВНЫХ',String(radN)+' · '+fmt(radN*1499),'подписки 1499 ₽/мес']
    ];
    $('dash-cards').innerHTML=cards.map(function(c){return '<div class="panel" style="padding:14px 16px"><div class="kicker">'+c[0]+'</div><div style="font-size:24px;font-family:Orbitron,sans-serif;color:var(--goldb);margin:6px 0 2px">'+c[1]+'</div><div class="note">'+c[2]+'</div></div>'}).join('');
    $('dash-note').textContent='';
  }catch(e){$('dash-note').textContent='Не удалось собрать сводку: '+e.message}
}
async function renderWarm(){
  try{
    const pr=await api('/rest/v1/lab_profiles?select=id,email,brand,sphere,goal,city');
    const lo=await fetchAll('/rest/v1/lab_orders?select=email,user_id,status,pay_uid');
    const dg=await fetchAll('/rest/v1/digital_orders?select=email,user_id,status');
    const LIVE=['confirmed','paid_check','work','ready','done','Подтверждён','Подтверждено','Выполняется','Готово','Завершён'];
    const engaged=new Set();
    lo.forEach(function(o){if(LIVE.includes(o.status)){if(o.email)engaged.add(String(o.email).toLowerCase());if(o.user_id)engaged.add(o.user_id)}});
    dg.forEach(function(o){if(o.status==='confirmed'){if(o.email)engaged.add(String(o.email).toLowerCase());if(o.user_id)engaged.add(o.user_id)}});
    const warm=pr.filter(function(p){
      const em=(p.email||'').toLowerCase();
      const touched=lo.some(function(o){return (o.email||'').toLowerCase()===em})||dg.some(function(o){return (o.email||'').toLowerCase()===em});
      return p.brand&&!engaged.has(p.id)&&!engaged.has(em)&&!touched;
    });
    $('warm-cnt').textContent=warm.length?warm.length+' клиент(ов) — анкета есть, покупок пока нет':'пусто: все с анкетами уже что-то заказали или заявка на подходе';
    const box=$('warm-box');box.innerHTML='';
    if(!warm.length){box.innerHTML='<div class="panel sp">Тёплых пока нет. Клиенты с анкетами и покупками — во вкладке КЛИЕНТЫ.</div>';return}
    warm.forEach(function(p){
      const d=document.createElement('div');d.className='card';
      d.innerHTML='<b>'+escH(p.brand||p.email)+'</b> <span class="note">'+escH(p.email||'')+(p.city?' · '+escH(p.city):'')+(p.sphere?' · '+escH(p.sphere):'')+'</span><br><span class="note">цель: '+escH(p.goal||'—')+'</span>';
      const acts=document.createElement('div');acts.className='acts';
      const b=document.createElement('button');b.className='btn gold';b.textContent='СКОПИРОВАТЬ ТЕКСТ КАСАНИЯ';
      b.onclick=function(){
        const t='Здравствуйте, '+(p.brand||'')+'! Это Дарья из лаборатории GEO-Апгрейд. Вы заполняли у нас анкету'+(p.sphere?' («'+p.sphere+'»':'')+(p.city?', '+p.city:'')+(p.sphere?')':'')+' — спасибо за доверие. Судя по цели'+(p.goal?' («'+p.goal+'»':'')+(p.goal?')':'')+', начнём с бесплатного мини-аудита видимости: покажу, как ваш бренд сейчас видят ChatGPT, Алиса и Яндекс Нейро, и что мешает ИИ рекомендовать вас. Это 15 минут и без обязательств. Когда удобно?';
        if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){toast('Текст скопирован — вставьте в переписку')}).catch(function(){window.prompt('Скопируйте текст:',t)})}
        else window.prompt('Скопируйте текст:',t);
      };
      acts.appendChild(b);d.appendChild(acts);box.appendChild(d);
    });
  }catch(e){$('warm-box').innerHTML='<div class="panel err">Ошибка: '+e.message+'</div>'}
}
async function renderOrders(){
  try{
    const f=$('ord-filter').value;
    const q=f==='all'?'/rest/v1/lab_orders?order=created_at.desc':'/rest/v1/lab_orders?status=eq.'+f+'&order=created_at.desc';
    const list=await fetchAll(q);
    const labAll=(await fetchAll('/rest/v1/lab_orders?select=id')).length;
    let appAll=0;try{appAll=(await fetchAll('/rest/v1/app_orders?select=id')).length}catch(e){}
    $('n-all').textContent=String(labAll+appAll);
    $('n-wait').textContent=String(list.filter(function(x){return x.status!=='confirmed'}).length);
    $('n-ok').textContent=String(list.filter(function(x){return x.status==='confirmed'}).length);
    const box=$('ord-box');box.innerHTML='';
    if(!list.length){box.innerHTML='<div class="panel sp">Заявок в базе нет. Примечание: заявка из кабинета попадает сюда, только если клиент был вошёл через аккаунт (magic-link). Если заказ сделан в сессии «данные хранятся в вашем браузере» — он живёт только в браузере, и админка его не видит. Чтобы проверить: зайди в кабинете через аккаунт и сделай тестовый заказ — он появится здесь сразу.</div>';return}
    list.forEach(function(o){
      const d=document.createElement('div');d.className='card';
      const top=document.createElement('div');top.className='top';
      const l=document.createElement('div');
      l.innerHTML='<b>'+(o.service_name||'услуга')+'</b><br><span class="note">'+(o.email||'—')+' · '+fmt(o.amount)+' · '+dt(o.created_at)+(o.pay_uid?' · <span class="mono">'+String(o.pay_uid).slice(0,13)+'</span>':'')+(o.status==='work'&&o.due_date?' · срок до '+dt(o.due_date):'')+'</span>';
      top.appendChild(l);
      const st=document.createElement('span');
      st.className='badge '+(o.status==='confirmed'?'ok':(o.status==='paid_check'?'wait':'wait'));
      st.textContent=o.status==='confirmed'?'ПОДТВЕРЖДЕНО':(o.status==='paid_check'?'ЧЕК ПОЛУЧЕН':'НА ПРОВЕРКЕ');
      top.appendChild(st);
      d.appendChild(top);
      const acts=document.createElement('div');acts.className='acts';
      const sel=document.createElement('select');sel.style.cssText='max-width:170px';
      [['pending','На проверке'],['paid_check','Чек получен'],['confirmed','Подтверждено'],['work','В работе'],['ready','Готово'],['done','Завершено'],['cancel','Отменено']].forEach(function(x){const op=document.createElement('option');op.value=x[0];op.textContent=x[1];if((o.status||'')===x[0])op.selected=true;sel.appendChild(op)});
      sel.onchange=function(){setSt(o,sel.value)};
      acts.appendChild(sel);
      const bDue=document.createElement('button');bDue.className='btn mute';bDue.textContent=(o.status==='work'&&o.due_date)?('СРОК ДО '+dt(o.due_date)):'УСТАНОВИТЬ СРОК';
      bDue.onclick=async function(){const v=await askPrompt('СРОК ГОТОВНОСТИ','дата в формате ГГГГ-ММ-ДД, например 2026-11-15',o.due_date||'');if(v===null)return;try{await api('/rest/v1/lab_orders?id=eq.'+o.id,'PATCH',{due_date:v});toast('Срок обновлён');await renderOrders()}catch(e){toast('Не вышло: '+e.message)}};
      acts.appendChild(bDue);
      const bE=document.createElement('button');bE.className='btn';bE.textContent='РЕДАКТИРОВАТЬ';
      bE.onclick=async function(){
        const patch=await askEdit('ЗАЯВКА УСЛУГИ · РЕДАКТИРОВАНИЕ',[
          {k:'service_name',label:'услуга',value:o.service_name||''},
          {k:'amount',label:'сумма, ₽ (0 — по договорённости)',type:'number',value:o.amount||0},
          {k:'email',label:'email клиента',type:'email',value:o.email||''},
          {k:'due_date',label:'срок готовности (ГГГГ-ММ-ДД)',value:o.due_date||''},
          {k:'status',label:'статус',type:'select',value:o.status||'pending',opts:[['pending','На проверке'],['paid_check','Чек получен'],['confirmed','Подтверждено'],['work','В работе'],['ready','Готово'],['done','Завершено'],['cancel','Отменено'],['Обработка','Обработка (старый формат)'],['Подтверждён','Подтверждён (старый формат)'],['Выполняется','Выполняется (старый формат)'],['Готово','Готово (старый формат)'],['Завершён','Завершён (старый формат)'],['Отменён','Отменён (старый формат)']]}
        ]);
        if(patch===null)return;
        if(!Object.keys(patch).length){toast('Изменений нет');return}
        try{await api('/rest/v1/lab_orders?id=eq.'+o.id,'PATCH',patch);toast('Заявка обновлена');await renderOrders()}catch(e){toast('Не вышло: '+e.message)}
      };
      acts.appendChild(bE);
      if(o.status!=='confirmed'){
        const b1=document.createElement('button');b1.className='btn gold';b1.textContent='ПОДТВЕРДИТЬ';
        b1.onclick=function(){setSt(o,'confirmed')};acts.appendChild(b1);
        if(o.status!=='paid_check'){const b2=document.createElement('button');b2.className='btn';b2.textContent='ЧЕК ПОЛУЧЕН';
          b2.onclick=function(){setSt(o,'paid_check')};acts.appendChild(b2)}
        const b3=document.createElement('button');b3.className='btn danger';b3.textContent='УДАЛИТЬ';
        b3.onclick=async function(){
          const ok=await askConfirm('Удалить заявку?','Заявка «'+attH(o.service_name||'')+'» от '+attH(o.email||'—')+' будет удалена из базы безвозвратно.',{ok:'УДАЛИТЬ',danger:true});
          if(ok)delOrder(o);
        };acts.appendChild(b3);
      }else{
        const bd=document.createElement('button');bd.className='btn danger';bd.textContent='УДАЛИТЬ ОПЛАЧЕННЫЙ';
        bd.onclick=async function(){
          const ok=await askConfirm('Удалить оплаченный заказ?','Заказ «'+attH(o.service_name||'')+'» от '+attH(o.email||'')+' уже оплачен и подтверждён. Удалить его навсегда? Заявка исчезнет и у клиента в кабинете. Отменить удаление нельзя.',{ok:'УДАЛИТЬ НАВСЕГДА',danger:true});
          if(ok)delOrder(o);
        };acts.appendChild(bd);
      }
      d.appendChild(acts);
      box.appendChild(d);
    });
  }catch(e){$('ord-box').innerHTML='<div class="panel err">Ошибка загрузки: '+e.message+'</div>'}
}
const DIGP={'A10':['Курс «Проверь бренд в ИИ за вечер»',990],'A1':['Чек-лист «Проверь бренд в нейросетях»',190],'A2':['20 промптов для AI-видимости',150],'A3':['Шаблон AI-Паспорта компании',490]};
async function renderDigital(){
  try{
    const f=$('dig-filter').value;
    const q=f==='all'?'/rest/v1/digital_orders?order=created_at.desc':'/rest/v1/digital_orders?status=eq.'+f+'&order=created_at.desc';
    const list=await fetchAll(q);
    $('n-dig').textContent=String(list.filter(function(x){return x.status!=='confirmed'}).length);
    const box=$('dig-box');box.innerHTML='';
    const paidBox=$('dig-paid');paidBox.innerHTML='<div class="sp" style="margin:0 0 6px">ПОДТВЕРЖДЁННЫЕ (последние 20):</div>';
    if(!list.length){box.innerHTML='<div class="panel sp">Цифровых заказов пока нет.</div>';paidBox.innerHTML='';return}
    list.forEach(function(o){
      const confirmed=o.status==='confirmed';
      const d=document.createElement('div');d.className='card';
      const top=document.createElement('div');top.className='top';
      const l=document.createElement('div');
      l.innerHTML='<b>'+(o.product_id||'—')+' · '+(o.product_name||'продукт')+'</b> <span class="badge wait" style="margin-left:6px">'+proLabel(o.product_id)+'</span><br><span class="note">'+(o.email||'—')+' · '+fmt(o.amount)+' · '+dt(o.created_at)+(o.note?' · '+o.note:'')+'</span>';
      top.appendChild(l);
      const st=document.createElement('span');
      st.className='badge '+(confirmed?'ok':'wait');
      st.textContent=confirmed?('ПОДТВЕРЖДЕНО'+(o.paid_at?' · '+dt(o.paid_at):'')):'ОЖИДАЕТ';
      top.appendChild(st);
      d.appendChild(top);
      const acts=document.createElement('div');acts.className='acts';
      const bE=document.createElement('button');bE.className='btn';bE.textContent='РЕДАКТИРОВАТЬ';
      bE.onclick=async function(){
        const patch=await askEdit('ЦИФРОВАЯ ПОКУПКА · РЕДАКТИРОВАНИЕ',[
          {k:'email',label:'email клиента',type:'email',value:o.email||''},
          {k:'amount',label:'сумма, ₽',type:'number',value:o.amount||0},
          {k:'product_name',label:'название продукта',value:o.product_name||''},
          {k:'note',label:'заметка (чек СБП / подарок / тест-драйв)',type:'textarea',value:o.note||''},
          {k:'status',label:'статус',type:'select',value:o.status||'pending',opts:[['pending','Ожидает'],['confirmed','Подтверждено']]}
        ]);
        if(patch===null)return;
        if(!Object.keys(patch).length){toast('Изменений нет');return}
        try{await api('/rest/v1/digital_orders?id=eq.'+o.id,'PATCH',patch);toast('Покупка обновлена');await renderDigital()}catch(e){toast('Не вышло: '+e.message)}
      };
      acts.appendChild(bE);
      if(!confirmed){
        const b1=document.createElement('button');b1.className='btn gold';b1.textContent='ПОДТВЕРДИТЬ ОПЛАТУ';
        b1.onclick=function(){setDigitalSt(o)};acts.appendChild(b1);
      }
      const b2=document.createElement('button');b2.className='btn danger';b2.textContent='УДАЛИТЬ';
      b2.onclick=async function(){
        const ok=await askConfirm('Удалить цифровую заявку?','Покупка «'+attH(o.product_id||'')+'» у '+attH(o.email||'—')+(confirmed?' уже ПОДТВЕРЖДЕНА: доступ у клиента закроется немедленно. ':'')+'Удаление безвозвратно.',{ok:'УДАЛИТЬ',danger:true});
        if(ok)delDigital(o);
      };
      acts.appendChild(b2);
      d.appendChild(acts);
      box.appendChild(d);
      if(confirmed){const c2=document.createElement('div');c2.className='card';
        c2.innerHTML='<div class="top"><div><b>'+(o.product_id||'—')+' · '+(o.product_name||'')+'</b> <span class="badge ok" style="margin-left:6px">'+proLabel(o.product_id)+'</span><br><span class="note">'+(o.email||'')+' · '+dt(o.paid_at||o.created_at)+(o.note?' · '+o.note:'')+'</span></div><div class="acts"></div></div>';
        const dc=c2.querySelector('.acts');
        const del=document.createElement('button');del.className='btn danger';del.textContent='УДАЛИТЬ';
        del.onclick=async function(){
          const ok=await askConfirm('Удалить подтверждённую покупку?','Покупка «'+attH(o.product_id||'')+'» у клиента '+attH(o.email||'')+' подтверждена: доступ у клиента закроется немедленно. Отменить удаление нельзя.',{ok:'УДАЛИТЬ НАВСЕГДА',danger:true});
          if(ok)delDigital(o);
        };
        dc.appendChild(del);
        paidBox.appendChild(c2)}
    });
  }catch(e){$('dig-box').innerHTML='<div class="panel err">Ошибка цифровых заказов: '+e.message+'</div>'}
}
async function setDigitalSt(o){
  try{await api('/rest/v1/digital_orders?id=eq.'+o.id,'PATCH',{status:'confirmed',paid_at:new Date().toISOString()});toast('Оплата подтверждена — продукт открыт клиенту');await renderDigital()}catch(e){toast('Не вышло: '+e.message)}
}
async function delDigital(o){
  try{
    await api('/rest/v1/digital_orders?id=eq.'+o.id,'DELETE');
    const chk=await api('/rest/v1/digital_orders?id=eq.'+o.id);
    const still=(chk||[]).some(function(x){return x.id===o.id});
    if(still){toast('База НЕ разрешила удаление (RLS): покупка осталась. SQL-политика — в блоке SQL на вкладке ЗАКАЗЫ ИЗ ПРИЛОЖЕНИЙ.');return}
    toast('Удалено безвозвратно — из кабинета клиента исчезнет в течение минуты');
    await renderDigital()
  }catch(e){toast('Не вышло: '+e.message)}
}
async function addDigital(confirmed){
  const em=$('dg-email').value.trim().toLowerCase(),pid=$('dg-product').value,amt=parseInt($('dg-amount').value,10)||DIGP[pid][1];
  if(!em){$('dg-ok').textContent='';toast('Введи email клиента');return}
  let uid='';
  try{const arr=await api('/rest/v1/lab_orders?email=eq.'+encodeURIComponent(em)+'&select=user_id');uid=(arr&&arr[0]&&arr[0].user_id)||''}catch(e){}
  try{
    await api('/rest/v1/digital_orders','POST',{email:em,user_id:uid||null,product_id:pid,product_name:DIGP[pid][0],amount:amt,status:confirmed?'confirmed':'pending',paid_at:confirmed?new Date().toISOString():null,note:$('dg-note').value.trim()||null});
    $('dg-ok').textContent='Выдано ✓';
    $('dg-email').value='';$('dg-note').value='';
    await renderDigital();
  }catch(e){$('dg-ok').textContent='Не вышло: '+e.message}
}
$('dig-refresh').onclick=renderDigital;
$('dig-filter').onchange=renderDigital;
$('dg-add').onclick=function(){addDigital(true)};
$('dg-add-pend').onclick=function(){addDigital(false)};
