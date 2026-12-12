async function setSt(o,s){
  try{await api('/rest/v1/lab_orders?id=eq.'+o.id,'PATCH',{status:s});toast('Статус обновлён');await renderOrders()}catch(e){toast('Не вышло: '+e.message)}
}
async function delOrder(o){
  try{
    await api('/rest/v1/lab_orders?id=eq.'+o.id,'DELETE');
    const chk=await api('/rest/v1/lab_orders?id=eq.'+o.id);
    const still=(chk||[]).some(function(x){return x.id===o.id});
    if(still){toast('База НЕ разрешила удаление (RLS): заявка осталась. SQL-политика — в блоке SQL на вкладке ЗАКАЗЫ ИЗ ПРИЛОЖЕНИЙ.');return}
    toast('Заявка удалена');await renderOrders()
  }catch(e){toast('Не вышло: '+e.message)}
}
async function renderClients(){
  try{
    const list=await fetchAll('/rest/v1/lab_orders?select=email,user_id,created_at');
    const map={};
    list.forEach(function(o){const e=(o.email||'').toLowerCase();if(!e)return;if(!map[e])map[e]={n:0,last:null,uid:o.user_id};map[e].n++;const c=o.created_at;if(!map[e].last||c>map[e].last)map[e].last=c});
    let prof={};
    try{prof=await api('/rest/v1/profiles?select=*');}catch(e){}
    const byId={};(prof||[]).forEach(function(p){byId[p.id]=p});
    $('n-cli').textContent=String(Object.keys(map).length);
    let radm={};
    try{
      const rr=await api('/rest/v1/radar_clients?select=id,email,status,active_until');
      let repm={};try{const rp=await api('/rest/v1/radar_reports?select=radar_id');(rp||[]).forEach(function(p){repm[p.radar_id]=(repm[p.radar_id]||0)+1})}catch(e){}
      (rr||[]).forEach(function(r){const e=(r.email||'').toLowerCase();if(e)radm[e]={st:r.status||'new',until:r.active_until,reps:repm[r.id]||0}});
    }catch(e){}
    const box=$('cli-box');box.innerHTML='';
    const keys=Object.keys(map);
    if(!keys.length){box.innerHTML='<div class="panel sp">Пока нет клиентов с заявками.</div>';return}
    keys.sort().forEach(function(e){
      const m=map[e];const p=byId[m.uid]||{};
      const d=document.createElement('div');d.className='card';
      const rd=radm[e];
      const radline=rd?'<br><span style="color:#00FF9C;font-family:Orbitron;font-size:9.5px;letter-spacing:.08em">РАДАР · '+({new:'ЗАЯВКА ПРИНЯТА',configured:'НА СОГЛАСОВАНИИ',active:'АКТИВНА'+(rd.until?' · до '+rd.until:''),paused:'ПАУЗА'}[rd.st]||'ЗАЯВКА ПРИНЯТА')+' · отчётов: '+rd.reps+'</span>':'';
      d.innerHTML='<div class="top"><div><b>'+(p.full_name||e)+'</b><br><span class="note">'+e+' · заявок: '+m.n+' · последняя: '+dt(m.last)+radline+'</span></div><span class="mono">uid '+(m.uid||'').slice(0,8)+'</span></div>';
      const acts=document.createElement('div');acts.className='acts';
      const bp=document.createElement('button');bp.className='btn';bp.textContent='ПРОФИЛЬ';
      bp.onclick=function(){detailFor({id:m.uid,email:e},d)};acts.appendChild(bp);
      d.appendChild(acts);
      box.appendChild(d);
    });
  }catch(e){$('cli-box').innerHTML='<div class="panel err">Ошибка: '+e.message+'</div>'}
}
async function renderReports(){
  try{
    const list=await fetchAll('/rest/v1/lab_reports?order=created_at.desc');
    const box=$('rp-box');box.innerHTML='';
    if(!list.length){box.innerHTML='<div class="panel sp">Отчётов пока нет.</div>';return}
    list.forEach(function(x){
      const d=document.createElement('div');d.className='card';
      const top=document.createElement('div');top.className='top';
      top.innerHTML='<div><b>'+(x.name||'документ')+'</b><br><span class="note">'+(x.email||'')+' · '+(x.date||dt(x.created_at))+(x.note?' · '+x.note:'')+'</span></div>';
      const open=document.createElement('button');open.className='btn mute';open.textContent='ОТКРЫТЬ';
      open.onclick=function(){const u=x.url||'';window.open(u.indexOf('http')===0?u:('https://geo-upgrade.ru/'+u),'_blank','noopener')};
      top.appendChild(open);
      const ed=document.createElement('button');ed.className='btn';ed.textContent='РЕДАКТИРОВАТЬ';
      ed.onclick=async function(){
        const patch=await askEdit('ОТЧЁТ · РЕДАКТИРОВАНИЕ',[
          {k:'name',label:'название',value:x.name||''},
          {k:'url',label:'ссылка (URL или путь на сайте)',value:x.url||''},
          {k:'date',label:'дата (ГГГГ-ММ-ДД)',value:x.date||''},
          {k:'note',label:'заметка',value:x.note||''}
        ]);
        if(patch===null)return;
        if(!Object.keys(patch).length){toast('Изменений нет');return}
        try{await api('/rest/v1/lab_reports?id=eq.'+x.id,'PATCH',patch);toast('Отчёт обновлён');await renderReports()}catch(e){toast('Не вышло: '+e.message)}
      };
      top.appendChild(ed);
      const del=document.createElement('button');del.className='btn danger';del.textContent='УДАЛИТЬ';
      del.onclick=async function(){
        const ok=await askConfirm('Удалить отчёт?','Отчёт «'+attH(x.name||'документ')+'» ('+attH(x.email||'—')+') будет удалён. У клиента он исчезнет из кабинета. Отменить нельзя.',{ok:'УДАЛИТЬ',danger:true});
        if(!ok)return;
        try{
          await api('/rest/v1/lab_reports?id=eq.'+x.id,'DELETE');
          const chk=await api('/rest/v1/lab_reports?id=eq.'+x.id);
          const still=(chk||[]).some(function(y){return y.id===x.id});
          if(still){toast('База НЕ разрешила удаление (RLS): отчёт остался.');return}
          toast('Отчёт удалён');await renderReports()
        }catch(e){toast('Не вышло: '+e.message)}
      };
      top.appendChild(del);
      d.appendChild(top);
      box.appendChild(d);
    });
  }catch(e){$('rp-box').innerHTML='<div class="panel err">Ошибка: '+e.message+'</div>'}
}
async function addReport(){
  const em=$('rp-email').value.trim().toLowerCase(),nm=$('rp-name').value.trim(),url=$('rp-url').value.trim();
  if(!em||!nm||!url){$('rp-ok').textContent='';toast('Заполни email, название и ссылку');return}
  try{
    // user_id по email: ищем среди lab_orders (клиент делал заявки)
    const arr=await api('/rest/v1/lab_orders?email=eq.'+encodeURIComponent(em)+'&select=user_id');
    const uid=(arr&&arr[0]&&arr[0].user_id)||'';
    if(!uid){$('rp-ok').textContent='Клиент с таким email ещё не делал заявок — отчёт выдавать некому.';return}
    await api('/rest/v1/lab_reports','POST',{user_id:uid,email:em,name:nm,url:url,date:$('rp-date').value.trim(),note:$('rp-note').value.trim()});
    $('rp-ok').textContent='Выдано ✓';
    $('rp-email').value='';$('rp-name').value='';$('rp-url').value='';$('rp-note').value='';$('rp-date').value='';
    await renderReports();
  }catch(e){$('rp-ok').textContent='Не вышло: '+e.message}
}
function srcLabel(s){
  if(s==='dice')return 'Кубики';
  if(s==='fabula')return 'Фабула';
  if(s==='geo-site')return 'Сайт (кабинет)';
  if(s==='geo-academy')return 'Академия';
  if(s==='geo-app')return 'Приложение GEO-Апгрейд';
  if(s==='georeestr')return 'ГЕО-Реестр';
  return '— (до 18.11)';
}
function proLabel(pid){
  pid=(pid||'')+'';
  if(pid==='FAB-PRO')return 'Фабула';
  if(pid.indexOf('DICE')===0)return 'Кубики';
  return 'Кабинет/сайт';
}
async function renderUsers(){
  try{
    let arr=null,src='';
    try{arr=await api('/rest/v1/rpc/admin_users_list');src='полный список · auth.users';}catch(e){}
    if(!Array.isArray(arr)||!arr.length){
      try{arr=await api('/rest/v1/profiles?select=*');src='profiles (частичный список)';}catch(e){}
    }
    const list=(arr||[]).map(function(x){
      return {id:x.uid||x.id||'',email:(x.email||'').toLowerCase(),name:x.name||x.full_name||'',created:(x.created||x.created_at||'')};
    }).filter(function(x){return x.email||x.id;});
    let srcMap={};
    try{const us=await api('/rest/v1/user_sources?select=email,source');(us||[]).forEach(function(x){srcMap[(x.email||'').toLowerCase()]=x.source})}catch(e){}
    list.forEach(function(u){u.source=srcMap[(u.email||'').toLowerCase()]||((u.source||''))});
    list.sort(function(a,b){return (b.created||'').localeCompare(a.created||'')});
    const st=$('n-users');if(st)st.textContent=String(list.length);
    const sl=$('users-src');if(sl)sl.textContent=src?('/ '+src):'';
    const q=(($('users-search')||{}).value||'').trim().toLowerCase();
    const fl=q?list.filter(function(u){return ((u.email||'')+' '+(u.name||'')).toLowerCase().indexOf(q)>=0}):list;
    const box=$('users-box');box.innerHTML='';
    if(!list.length){box.innerHTML='<div class="panel sp">Зарегистрированных пока нет — или запустите SQL admin_users_list (функцию даст Алиса), чтобы вкладка видела всех пользователей базы.</div>';return}
    if(!fl.length){box.innerHTML='<div class="panel sp">Ничего не найдено по запросу «'+q+'».</div>';return}
    fl.forEach(function(u){
      const d=document.createElement('div');d.className='card';
      d.innerHTML='<div class="top"><div><b>'+(u.email||'(без email)')+'</b><br><span class="note">'+(u.name||'имя не указано')+(u.created?' · с '+String(u.created).slice(0,10).split('-').reverse().join('.'):'')+'</span></div><span class="mono">uid '+(u.id||'').slice(0,8)+'</span> <span class="badge wait" style="margin-left:6px">'+srcLabel(u.source)+'</span></div>';
      const acts=document.createElement('div');acts.className='acts';
      const bp=document.createElement('button');bp.className='btn';bp.textContent='ПРОФИЛЬ';
      bp.onclick=function(){detailFor(u,d)};acts.appendChild(bp);
      const bd=document.createElement('button');bd.className='btn danger';bd.textContent='УДАЛИТЬ АККАУНТ';
      bd.onclick=function(){delUser(u)};acts.appendChild(bd);
      d.appendChild(acts);
      box.appendChild(d);
    });
  }catch(e){const box=$('users-box');if(box)box.innerHTML='<div class="panel err">Ошибка загрузки пользователей: '+e.message+'</div>'}
}

$('au-login').onclick=login;
$('au-pass').addEventListener('keydown',function(e){if(e.key==='Enter')login()});
$('out').onclick=logout;
$('ord-refresh').onclick=renderOrders;
$('ord-filter').onchange=renderOrders;
$('rp-add').onclick=addReport;
$('users-refresh').onclick=renderUsers;
$('warm-refresh').onclick=renderWarm;
$('dash-refresh').onclick=renderDash;
var _usrTO=null;$('users-search').oninput=function(){clearTimeout(_usrTO);_usrTO=setTimeout(renderUsers,300)};
$('ord-csv').onclick=async function(){try{const l=await fetchAll('/rest/v1/lab_orders?order=created_at.desc');csvSave('lab-orders.csv',[['дата','статус','услуга','email','сумма','uid']].concat(l.map(function(o){return [dt(o.created_at),o.status||'',o.service_name||'',o.email||'',o.amount||'',o.pay_uid||'']})))}catch(e){toast('Не вышло: '+e.message)}};
$('dig-csv').onclick=async function(){try{const l=await fetchAll('/rest/v1/digital_orders?order=created_at.desc');csvSave('digital-orders.csv',[['дата','статус','продукт','email','сумма','uid']].concat(l.map(function(o){return [dt(o.created_at),o.status||'',o.product_id||'',o.email||'',o.amount||'',o.user_id||'']})))}catch(e){toast('Не вышло: '+e.message)}};
$('users-csv').onclick=async function(){try{const l=await api('/rest/v1/rpc/admin_users_list');csvSave('users.csv',[['email','имя','дата регистрации','uid']].concat((l||[]).map(function(u){return [u.email||'',u.name||u.full_name||'',String(u.created||u.created_at||'').slice(0,10),u.uid||'']})))}catch(e){toast('Не вышло: '+e.message)}};
function csvSave(name,rows){const csv='\ufeff'+rows.map(function(r){return r.map(function(c){c=String(c==null?'':c);return '"'+c.replace(/"/g,'""')+'"'}).join(';')}).join('\r\n');const b=new Blob([csv],{type:'text/csv;charset=utf-8'});const el=document.createElement('a');el.href=URL.createObjectURL(b);el.download=name;document.body.appendChild(el);el.click();el.remove()}
async function delUser(u){
  const ok=await askConfirm('Удалить аккаунт безвозвратно?','Будут удалены: все заявки на услуги, цифровые покупки, отчёты и анкета пользователя '+attH(u.email||String(u.id))+'. Регистрация исчезнет из базы. Отменить нельзя.',{ok:'УДАЛИТЬ АККАУНТ',danger:true,phrase:{word:'ДА',label:'Для подтверждения введи слово «ДА» (заглавными)'}});
  if(!ok)return;
  try{
    const res=await api('/rest/v1/rpc/admin_delete_user','POST',{p_uid:u.id});
    const msg=typeof res==='string'?res:String(JSON.stringify(res));
    if(/УДАЛЕНО/.test(msg)){toast('Аккаунт удалён: '+msg.replace('УДАЛЕНО: ',''));await renderUsers();await Promise.all([renderOrders(),renderDigital(),renderClients()])}
    else toast('Не удалено: '+msg);
  }catch(e){toast('Не вышло: '+e.message)}
}

/* ================= РАДАР ================= */
let radarCache=[];
let radarRepCounts={};
let radarReps={};
function radBadge(txt,color){return '<span class="badge" style="border-color:'+color+';color:'+color+'">'+txt+'</span>'}
function radStatus(r){
  const out=[];
  out.push(radBadge((r.status||'new').toUpperCase(),{new:'#FFD66E',configured:'#00E5FF',active:'#7CFC9B',paused:'#8A86A0'}[r.status]||'#FFD66E'));
  if((r.status||'new')==='active')out.push(radBadge('АВТОМАТИКА ВКЛЮЧЕНА','#00FF9C'));
  if((r.pay_status||'not_paid')==='paid')out.push(radBadge('ОПЛАЧЕНО','#7CFC9B'));else out.push(radBadge('НЕ ОПЛАЧЕНО','#FF4FD8'));
  if((r.approve_status||'none')==='approved')out.push(radBadge('ЗАПРОСЫ СОГЛАСОВАНЫ','#7CFC9B'));
  else if((r.approve_status||'none')==='changes')out.push(radBadge('ПРАВКИ КЛИЕНТА','#FFD66E'));
  else if((r.approve_status||'none')==='sent')out.push(radBadge('НА СОГЛАСОВАНИИ','#00E5FF'));
  return out.join(' ');
}
async function renderRadar(){
  try{
    const list=await api('/rest/v1/radar_clients?order=created_at.desc');
    radarCache=list;
    try{const rr=await api('/rest/v1/radar_reports?order=created_at.desc');radarRepCounts={};radarReps={};(rr||[]).forEach(function(p){const k=p.radar_id;radarRepCounts[k]=(radarRepCounts[k]||0)+1;(radarReps[k]=radarReps[k]||[]).push(p)})}catch(e){radarRepCounts={};radarReps={}}
    const todayIso=new Date().toISOString().slice(0,10);
    const nrad=$('n-rad');if(nrad)nrad.textContent=String(list.filter(function(r){return (r.status||'new')==='active'&&(!r.active_until||r.active_until>=todayIso)}).length);
    const tb=document.querySelector('[data-tab="tab-radar"]');
    const fresh=list.filter(function(r){return (r.status||'new')==='new'}).length;
    if(tb)tb.textContent='РАДАР'+(fresh?' · '+fresh:'');
    const box=$('radar-box');if(!box)return;box.innerHTML='';
    if(!list.length){box.innerHTML='<div class="panel sp">Подписчиков пока нет — анкета живёт на radar-start.html.</div>';return}
    list.forEach(function(r){box.appendChild(radCard(r))});
  }catch(e){const box=$('radar-box');if(box)box.innerHTML='<div class="panel sp">Не загрузилось: '+escH(e.message)+'</div>'}
}
function radQueriesText(q){
  try{if(Array.isArray(q))return q.map(function(x){return typeof x==='string'?x:String(x.query||'')}).filter(Boolean).join('\n')}catch(e){}
  return '';
}
function radCard(r){
  const d=document.createElement('div');d.className='card';
  let h='<div class="top"><div><b>'+escH(r.brand||r.name||'—')+'</b> '+radStatus(r)+'<br>'
       +'<span class="note">'+escH(r.email||'—')+' · '+escH(r.city||'—')+' · '+escH(r.niche||'—')+' · '+dt(r.created_at)
       +(r.active_until?' · подписка до '+dt(r.active_until):'')+'</span></div></div>';
  let det='';
  if(r.site_url)det+='<div class="udline"><b>Сайт:</b> '+escH(r.site_url)+'</div>';
  if(r.competitors)det+='<div class="udline"><b>Конкуренты:</b> '+escH(r.competitors)+'</div>';
  if(r.usp)det+='<div class="udline"><b>Чем отличается:</b> '+escH(r.usp)+'</div>';
  if(r.ai_should_say)det+='<div class="udline"><b>Должно звучать:</b> '+escH(r.ai_should_say)+'</div>';
  if(r.socials)det+='<div class="udline"><b>Соцсети:</b> '+escH(r.socials)+'</div>';
  if(r.notes)det+='<div class="udline"><b>Заметки:</b> '+escH(r.notes)+'</div>';
  if(r.approve_status==='changes'&&r.approve_comment)det+='<div class="udmsg" style="border-left:2px solid #FFD66E;padding-left:8px"><b>Правки клиента:</b> '+escH(r.approve_comment)+'</div>';
  if(det)h+='<div style="margin-top:6px">'+det+'</div>';
  if(r.status==='active'||r.status==='paused')h+='<div class="udline" style="margin-top:6px"><b>Автоматика:</b> '+(r.status==='paused'?'замеры на паузе':'замеры вт и сб 12:00 (НСК)')+' · отчётов выдано: '+(radarRepCounts[r.id]||0)+'</div>';
  const reps=(radarReps[r.id]||[]);
  h+='<div class="udh" style="margin-top:10px">ОТЧЁТЫ ('+reps.length+')</div>';
  if(!reps.length){h+='<div class="note" style="margin-top:4px">Отчётов пока не выдавали — кнопка «ВЫДАТЬ ОТЧЁТ» добавит первый, клиент увидит его в кабинете.</div>';}
  else{reps.forEach(function(p){h+='<div class="udline" style="padding:6px 0"><b>'+escH(p.title||'Отчёт')+'</b>'+(p.period?' · '+escH(p.period):'')+(p.created_at?' · '+dt(p.created_at):'')+(p.report_url?' · <a href="'+escH(p.report_url)+'" target="_blank" rel="noopener" style="color:#00F0FF;text-decoration:none">открыть →</a>':'')+'</div>'});}
  h+='<div style="margin-top:8px"><span class="udh">Запросы (по одному в строке, до 10)</span>'
    +'<textarea id="rq-'+r.id+'" rows="6" style="width:100%;background:#150B26;color:#fff;border:1px solid rgba(157,123,255,.35);border-radius:10px;padding:8px;font:12.5px Exo 2;resize:vertical">'+escH(radQueriesText(r.queries))+'</textarea></div>';
  h+='<div class="row" style="margin-top:8px">'
    +'<button class="btn" data-act="save" data-id="'+r.id+'">СОХРАНИТЬ ЗАПРОСЫ</button>'
    +'<button class="btn" data-act="send" data-id="'+r.id+'">ОТПРАВИТЬ НА СОГЛАСОВАНИЕ</button>'
    +'<button class="btn mute" data-act="pay" data-id="'+r.id+'">ОПЛАТА ПРОШЛА ✓</button>'
    +'<button class="btn mute" data-act="pause" data-id="'+r.id+'">'+((r.status==='paused')?'ВКЛЮЧИТЬ':'ПАУЗА')+'</button>'
    +'<button class="btn danger" data-act="del" data-id="'+r.id+'">УДАЛИТЬ</button>'
    +'<button class="btn gold" data-act="report" data-id="'+r.id+'">ВЫДАТЬ ОТЧЁТ</button>'
    +'</div>';
  if(r.approve_token&&r.approve_status!=='none'){
    h+='<div class="panel" style="margin-top:10px"><div class="udh">Ссылка согласования</div>'
      +'<div class="mono" style="word-break:break-all">https://geo-upgrade.ru/radar-approve.html?t='+r.approve_token+'</div>'
      +'<button class="btn mute" data-act="copy" data-id="'+r.id+'" style="margin-top:8px">СКОПИРОВАТЬ ПИСЬМО</button></div>';
  }
  d.innerHTML=h;
  d.querySelectorAll('button[data-act]').forEach(function(b){
    b.onclick=function(){radAct(b.dataset.act,b.dataset.id,r.id)};
  });
  return d;
}
function radLetter(r,tk){
  return 'Здравствуйте!\n\nВы заполнили анкету подписки GEO-радар — спасибо! Мы подобрали 10 стартовых запросов, по которым будем замерять видимость бренда «'+(r.brand||'')+'» в нейросетях (Алиса/YandexGPT и GigaChat).\n\nПосмотрите список и подтвердите по ссылке:\nhttps://geo-upgrade.ru/radar-approve.html?t='+tk+'\n\nЕсли что-то нужно поправить — там же можно отправить правки, мы учтём их до первого замера.\n\nПервый отчёт придёт в ближайший вторник или субботу на эту почту.\n\nЛаборатория GEO-Апгрейд\ngeo-upgrade.ru';
}
async function radAct(act,id){
  const r=radarCache.find(function(x){return x.id===id});if(!r)return;
  try{
    if(act==='save'){
      const ta=$('rq-'+id);if(!ta)return;
      const qs=ta.value.split('\n').map(function(s){return s.trim()}).filter(Boolean).slice(0,10);
      if(!qs.length){toast('Список пуст — впиши хотя бы один запрос');return}
      await api('/rest/v1/radar_clients?id=eq.'+id,'PATCH',{queries:qs});
      toast('Запросы сохранены ('+qs.length+' шт.)');await renderRadar();
    }else if(act==='send'){
      const ta=$('rq-'+id);if(ta){const qs=ta.value.split('\n').map(function(s){return s.trim()}).filter(Boolean).slice(0,10);if(qs.length)await api('/rest/v1/radar_clients?id=eq.'+id,'PATCH',{queries:qs})}
      const tk=crypto.randomUUID();
      await api('/rest/v1/radar_clients?id=eq.'+id,'PATCH',{approve_token:tk,approve_status:'sent',approve_sent_at:new Date().toISOString(),status:'configured'});
      const link='https://geo-upgrade.ru/radar-approve.html?t='+tk;
      const letter=radLetter(r,tk);
      if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(letter)}catch(e){}}
      await askConfirm('СОГЛАСОВАНИЕ ОТПРАВЛЕНО','Письмо скопировано в буфер обмена. Ссылка для клиента:<br><b style="word-break:break-all;color:#00F0FF">'+attH(link)+'</b><br><span class="note">Вставь письмо клиенту — ссылка внутри письма.</span>',{ok:'ГОТОВО'});
      await renderRadar();
    }else if(act==='pay'){
      const d=new Date();d.setDate(d.getDate()+30);
      const iso=d.toISOString().slice(0,10);
      await api('/rest/v1/radar_clients?id=eq.'+id,'PATCH',{pay_status:'paid',status:'active',active_until:iso});
      toast('Подписка активна до '+iso);await renderRadar();
    }else if(act==='pause'){
      const ns=(r.status==='paused')?'active':'paused';
      await api('/rest/v1/radar_clients?id=eq.'+id,'PATCH',{status:ns});
      toast(ns==='paused'?'Пауза':'Подписка включена');await renderRadar();
    }else if(act==='del'){
      const ok=await askConfirm('Удалить запись радара?','Анкета, статусы, запросы и согласование «'+attH(r.brand||'')+'» ('+attH(r.email||'—')+') будут удалены. Заявка «GEO-радар» в ЗАКАЗАХ тоже удалится, у клиента панель радара исчезнет. Отменить нельзя.',{ok:'УДАЛИТЬ',danger:true});
      if(!ok)return;
      await api('/rest/v1/radar_clients?id=eq.'+id,'DELETE');
      if(r.email){try{await api('/rest/v1/lab_orders?service_id=eq.radar-monthly&email=eq.'+encodeURIComponent(r.email),'DELETE')}catch(e){}}
      toast('Радар-запись удалена — у клиента панель исчезнет в течение минуты');
      await renderRadar();
    }else if(act==='report'){
      const url=await askPrompt('ОТЧЁТ ДЛЯ КЛИЕНТА','Публичная ссылка на отчёт (файл на хостинге или бакете)','');
      if(url==null)return;
      const ttl=await askPrompt('ОТЧЁТ ДЛЯ КЛИЕНТА','Название отчёта','Отчёт · '+new Date().toLocaleDateString('ru-RU'));
      if(ttl==null)return;
      const per=await askPrompt('ОТЧЁТ ДЛЯ КЛИЕНТА','Период','13.11.2026');
      if(per==null)return;
      await api('/rest/v1/radar_reports','POST',{radar_id:id,title:ttl,period:per,report_url:url});
      toast('Отчёт выдан — клиент увидит его в кабинете в течение минуты');
      await renderRadar();
    }
  }catch(e){toast('Не вышло: '+e.message)}
}
const rb=$('rad-refresh');if(rb)rb.onclick=renderRadar;
const rtb=document.querySelector('[data-tab="tab-radar"]');
if(rtb)rtb.addEventListener('click',function(){setTimeout(renderRadar,150)});

document.querySelectorAll('.tabbtn').forEach(function(b){b.onclick=function(){document.querySelectorAll('.tabbtn').forEach(function(x){x.classList.remove('active')});b.classList.add('active');document.querySelectorAll('.tabpanel').forEach(function(p){p.classList.toggle('active',p.id===b.dataset.tab)})}});

/* === ГЕО-РЕЕСТР (заявки + анкеты + регистрации) v1 · 02.12 === */
const GEO_TYPES={'nedvizhimost':'Недвижимость','kliniki':'Медицина и клиники','ecommerce':'E-commerce','obrazovanie':'Образование','autoprodazhi':'Авто','restorany':'Рестораны и HoReCa','other':'Другое'};
function geoType(t){return GEO_TYPES[t]||t||'—'}
function geoNext(s){return s==='новая'?'в работе':(s==='в работе'?'готово':'новая')}
async function renderGeo(){
  const gs=$('geo-status');
  if(!gs)return;
  gs.textContent='';
  try{
    const reqs=await api('/rest/v1/georeestr_requests?order=created_at.desc');
    let emails={};
    try{const ul=await api('/rest/v1/rpc/admin_users_list');(ul||[]).forEach(function(u){emails[(u.uid||u.id||'')+'']=(u.email||'').toLowerCase()})}catch(e){}
    const box=$('geo-req-box');box.innerHTML='';
    if(!reqs.length){box.innerHTML='<div class="panel sp">Заявок пока нет.</div>'}
    else{reqs.forEach(function(x){
      const d=document.createElement('div');d.className='card';
      const top=document.createElement('div');top.className='top';
      top.innerHTML='<div><b>'+geoType(x.business_type)+(x.business_custom?' · '+x.business_custom:'')+'</b><br><span class="note">'+(x.org_name||'')+' · '+(emails[(x.user_id||'')+'']||'email скрыт')+' · город: '+(x.city||'—')+' · '+(x.website||'')+' · '+dt(x.created_at)+' · статус: '+(x.status||'новая')+'</span></div>';
      const st=document.createElement('button');st.className='btn gold';st.textContent='СТАТУС → '+(x.status==='новая'?'В РАБОТУ':(x.status==='в работе'?'ГОТОВО':'НОВАЯ'));
      st.onclick=async function(){try{await api('/rest/v1/georeestr_requests?id=eq.'+x.id,'PATCH',{status:geoNext(x.status||'новая')});await renderGeo()}catch(e){toast('Не вышло: '+e.message)}};
      const gd=document.createElement('button');gd.className='btn danger';gd.textContent='УДАЛИТЬ';
      gd.onclick=async function(){
        const ok=await askConfirm('Удалить заявку реестра?','Заявка «'+attH(x.org_name||geoType(x.business_type))+'» ('+attH(x.city||'—')+') будет удалена безвозвратно. Если заявку ещё не обрабатывала — лучше не удалять, а отметить статусом.',{ok:'УДАЛИТЬ',danger:true});
        if(!ok)return;
        try{
          await api('/rest/v1/georeestr_requests?id=eq.'+x.id,'DELETE');
          const chk=await api('/rest/v1/georeestr_requests?id=eq.'+x.id);
          const still=(chk||[]).some(function(y){return y.id===x.id});
          if(still){toast('База НЕ разрешила удаление (RLS): заявка осталась. SQL-политика — в блоке SQL на вкладке ЗАКАЗЫ ИЗ ПРИЛОЖЕНИЙ.');return}
          toast('Заявка удалена');await renderGeo();
        }catch(e){toast('Не вышло: '+e.message)}
      };
      top.appendChild(gd);
      d.appendChild(top);
      if(x.details){const p=document.createElement('div');p.className='note';p.style.marginTop='6px';p.textContent='Пояснение: '+x.details;d.appendChild(p)}
      box.appendChild(d);
    })}
  }catch(e){gs.textContent='Заявки: '+e.message}
  try{
    const prs=await api('/rest/v1/georeestr_profiles?order=updated_at.desc');
    const pb=$('geo-prof-box');pb.innerHTML='';
    if(!prs.length){pb.innerHTML='<div class="panel sp">Анкет пока нет.</div>'}
    else{prs.forEach(function(x){
      const d=document.createElement('div');d.className='card';
      d.innerHTML='<div><b>'+(x.org_name||'(без названия)')+'</b><br><span class="note">'+geoType(x.business_type)+(x.business_custom?' · '+x.business_custom:'')+' · '+(x.city||'—')+' · '+(x.website||'')+' · '+(x.description||'')+'</span></div>';
      pb.appendChild(d);
    })}
  }catch(e){gs.textContent='Анкеты: '+e.message}
  try{
    const ul=await api('/rest/v1/rpc/admin_users_list');
    const ub=$('geo-users-box');ub.innerHTML='';
    const all=(ul||[]).map(function(x){return {uid:(x.uid||x.id||'')+'',email:(x.email||'').toLowerCase(),name:x.name||x.full_name||'',created:x.created||x.created_at||''}}).filter(function(x){return x.uid});
    const gReqs=await api('/rest/v1/georeestr_requests?select=user_id,org_name,created_at&order=created_at.desc');
    const gMap={};(gReqs||[]).forEach(function(q){const k=(q.user_id||'')+'';if(k&&!gMap[k])gMap[k]=q});
    const gProfs=await api('/rest/v1/georeestr_profiles?select=user_id,org_name&limit=1000');
    (gProfs||[]).forEach(function(q){const k=(q.user_id||'')+'';if(k&&!gMap[k])gMap[k]={org_name:q.org_name,created_at:''}});
    const list=all.filter(function(u){return gMap[u.uid]});
    const other=all.length-list.length;
    if(!list.length){
      ub.innerHTML='<div class="panel sp">Регистраций через ГЕО-Реестр пока нет. Полный список пользователей — на вкладке ПОЛЬЗОВАТЕЛИ.</div>';
    } else {
      list.forEach(function(u){
        const q=gMap[u.uid];
        const d=document.createElement('div');d.className='card';
        d.innerHTML='<span class="note">'+(u.created||'').slice(0,10)+'</span> <b>'+(u.name||'—')+'</b> · <span class="note">'+u.email+'</span> · <span class="tag gold">ГЕО-РЕЕСТР</span>'
          +(q&&q.org_name?'<br><span class="note">Заявка: '+escH(q.org_name)+' · '+dt(q.created_at)+'</span>':'');
        ub.appendChild(d);
      });
      if(other>0){const o=document.createElement('div');o.className='note';o.style.marginTop='8px';o.textContent='Прочие регистрации ('+other+') — с сайта geo-upgrade.ru, Кубиков и Академии — здесь не показаны: они на вкладке ПОЛЬЗОВАТЕЛИ.';ub.appendChild(o)}
    }
  }catch(e){gs.textContent='Регистрации: '+e.message}
}
var _geoR=$('geo-refresh');if(_geoR)_geoR.onclick=function(){renderGeo()};

/* === APP ORDERS (заявки из приложений) v1 · 26.11 === */
const APPP={geoapp:'GEO-Апгрейд',academy:'ГеоАкадемия',dice:'Кости',fabula:'Фабула'};
function appTime(t){try{if(!t)return '—';return new Date(t).toLocaleString('ru-RU')}catch(e){return t||'—'}}
async function renderApp(){
  const f=$('app-filter').value;
  try{
    const q=f==='all' ? '/rest/v1/app_orders?order=t.desc'
                      : '/rest/v1/app_orders?product=eq.'+encodeURIComponent(f)+'&order=t.desc';
    const list=await fetchAll(q);
    $('app-noc').textContent=String((list||[]).filter(function(o){return !o.has_contact}).length);
    const box=$('app-box');
    if(!list||!list.length){box.innerHTML='<div class="panel">Заявок из приложений пока нет.</div>';return}
    box.innerHTML='';
    list.forEach(function(o){
      const prod=(APPP[o.product]||o.product||'—');
      const d=document.createElement('div');d.className='card';
      const top=document.createElement('div');top.className='top';
      top.innerHTML='<div><b>#'+(o.n==null?'—':o.n)+' · '+escH(prod)+'</b> · '+escH(appTime(o.t))+'</div>'
        +(o.has_contact?'':'<span class="badge dn">БЕЗ КОНТАКТОВ</span>');
      d.appendChild(top);
      const inf=document.createElement('div');inf.className='note';inf.style.marginTop='6px';
      inf.innerHTML='Услуга: '+escH(o.service||'—')
        +'<br>Имя: '+escH(o.name||'—')+' · Email: '+escH(o.email||'—')+' · Телефон: '+escH(o.phone||'—')
        +'<br>Компания: '+escH(o.company||'—')+' · Сайт: '+escH(o.website||'—')
        +'<br>Источник: '+escH(o.source||'—')+' · Страница: '+escH(o.page||'—')
        +(o.message?'<br>'+escH(o.message).replace(/\n/g,'<br>'):'')
        +(o.ip?'<br>IP: '+escH(o.ip):'');
      d.appendChild(inf);
      const acts=document.createElement('div');acts.className='acts';
      const bE=document.createElement('button');bE.className='btn';bE.textContent='РЕДАКТИРОВАТЬ';
      bE.onclick=async function(){
        const patch=await askEdit('ЗАЯВКА ИЗ ПРИЛОЖЕНИЯ · РЕДАКТИРОВАНИЕ',[
          {k:'service',label:'услуга',value:o.service||''},
          {k:'name',label:'имя',value:o.name||''},
          {k:'email',label:'email',value:o.email||''},
          {k:'phone',label:'телефон',value:o.phone||''},
          {k:'company',label:'компания',value:o.company||''},
          {k:'website',label:'сайт',value:o.website||''},
          {k:'source',label:'источник',value:o.source||''},
          {k:'page',label:'страница',value:o.page||''},
          {k:'message',label:'сообщение',type:'textarea',value:o.message||''},
          {k:'has_contact',label:'контакты',type:'select',value:o.has_contact?'да':'нет',opts:[['да','Есть контакты'],['нет','БЕЗ контактов']]}
        ]);
        if(patch===null)return;
        if(!Object.keys(patch).length){toast('Изменений нет');return}
        if(patch.has_contact!=null)patch.has_contact=(patch.has_contact==='да');
        try{await api('/rest/v1/app_orders?id=eq.'+o.id,'PATCH',patch);toast('Заявка обновлена');await renderApp()}catch(e){toast('Не вышло: '+e.message)}
      };
      acts.appendChild(bE);
      const bD=document.createElement('button');bD.className='btn danger';bD.textContent='УДАЛИТЬ';
      bD.onclick=async function(){
        const ok=await askConfirm('Удалить заявку?','Заявка #'+(o.n==null?'—':o.n)+' «'+attH(o.service||'—')+'» от '+attH(o.email||o.name||'без контактов')+' будет удалена из базы безвозвратно.',{ok:'УДАЛИТЬ',danger:true});
        if(!ok)return;
        try{
          await api('/rest/v1/app_orders?id=eq.'+o.id,'DELETE');
          const chk=await api('/rest/v1/app_orders?id=eq.'+o.id);
          const still=(chk||[]).some(function(x){return x.id===o.id});
          if(still){toast('База НЕ разрешила удаление (RLS): заявка осталась. SQL-политика — в блоке SQL на этой вкладке, выполни его и повтори.');return}
          toast('Заявка удалена');await renderApp();
        }catch(e){toast('Не вышло: '+e.message)}
      };
      acts.appendChild(bD);
      d.appendChild(acts);
      box.appendChild(d);
    });
  }catch(e){
    const em=String(e.message||'');
    $('app-box').innerHTML='<div class="panel err">Ошибка: '+escH(em)+'</div>'
      +(em.indexOf('does not exist')>=0||em.indexOf('404')>=0
        ?'<div class="panel">Таблица app_orders ещё не создана — выполни SQL из блока ниже и нажми ОБНОВИТЬ.</div>':'');
  }
}
$('app-refresh').onclick=renderApp;
$('app-filter').onchange=renderApp;
$('app-csv').onclick=async function(){
  try{
    const f=$('app-filter').value;
    const q=f==='all' ? '/rest/v1/app_orders?order=t.desc'
                      : '/rest/v1/app_orders?product=eq.'+encodeURIComponent(f)+'&order=t.desc';
    const l=await fetchAll(q);
    csvSave('app-orders.csv',[['номер','время','продукт','услуга','имя','email','телефон','источник','страница','контакты','IP','сообщение']]
      .concat((l||[]).map(function(o){
        return [o.n==null?'':o.n,o.t||'',o.product||'',o.service||'',o.name||'',o.email||'',o.phone||'',o.source||'',o.page||'',o.has_contact?'да':'нет',o.ip||'',(o.message||'').replace(/\r?\n/g,' | ')];
      })));
  }catch(e){toast('Не вышло: '+e.message)}
};
const atb=document.querySelector('[data-tab="tab-app"]');
if(atb)atb.addEventListener('click',function(){setTimeout(renderApp,150)});

function escH(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function stLab(st){const m={pending:'ОЖИДАЕТ','paid_check':'ОПЛАТА ПРОВЕРЯЕТСЯ',confirmed:'ПОДТВЕРЖДЁН',work:'В РАБОТЕ',ready:'ГОТОВО',done:'ЗАВЕРШЁН',cancel:'ОТМЕНЁН','Ожидает':'ОЖИДАЕТ','Обработка':'ОПЛАТА ПРОВЕРЯЕТСЯ','Подтверждено':'ПОДТВЕРЖДЁН','В работе':'В РАБОТЕ','Готово':'ГОТОВО','Завершён':'ЗАВЕРШЁН','Отменён':'ОТМЕНЁН'};return m[st]||String(st||'—').toUpperCase()}
function stCol(st){return st==='confirmed'||st==='Подтверждено'||st==='Подтверждён'?'#00F0FF':(st==='ready'||st==='done'||st==='Готово'||st==='Завершён')?'#7CFFB2':(st==='cancel'||st==='Отменён')?'#FF4FD8':'#FFD66E'}
async function detailFor(u,cardEl){
  const ex=cardEl.nextElementSibling;
  if(ex&&ex.classList.contains('udcard')){ex.remove();return}
  document.querySelectorAll('.udcard').forEach(function(e2){e2.remove()});
  const d2=document.createElement('div');d2.className='card udcard';
  d2.innerHTML='<div class="udh">ПРОФИЛЬ · '+escH(u.email||'')+'<button class="btn mute udclose">ЗАКРЫТЬ</button></div><div class="sp">Загружаю данные клиента…</div>';
  cardEl.insertAdjacentElement('afterend',d2);
  d2.scrollIntoView({behavior:'smooth',block:'nearest'});
  const em=(u.email||'').toLowerCase();
  const uid=u.id||'';
  const ors=uid?('(user_id.eq.'+uid+',email.eq.'+encodeURIComponent(em)+')'):('(email.eq.'+encodeURIComponent(em)+')');
  const orb=uid?('(user_id.eq.'+uid+',email.eq.'+encodeURIComponent(em)+')'):('(email.eq.'+encodeURIComponent(em)+')');
  const out=await Promise.all([
    uid?api('/rest/v1/lab_profiles?id=eq.'+uid).catch(function(){return []}):Promise.resolve([]),
    api('/rest/v1/lab_orders?or='+ors+'&order=created_at.desc&select=id,status,service_name,amount,created_at').catch(function(){return []}),
    api('/rest/v1/digital_orders?or='+ors+'&order=created_at.desc&select=id,status,product_id,product_name,amount,created_at').catch(function(){return []}),
    api('/rest/v1/lab_reports?or='+orb+'&order=created_at.desc&select=id,name,email,date,created_at').catch(function(){return []}),
    api('/rest/v1/lab_fav?or='+orb+'&order=created_at.desc&select=id,url,title,created_at').catch(function(){return []}),
    api('/rest/v1/assistant_log?or='+orb+'&order=created_at.desc&limit=40&select=id,role,text,page,created_at').catch(function(){return []}),
    api('/rest/v1/crm_notes?or='+orb+'&order=created_at.desc&select=id,body,created_at').catch(function(){return []})
  ]);
  const prof=(out[0]||[])[0]||null;
  const orders=out[1]||[],digs=out[2]||[],reps=out[3]||[],favs=out[4]||[],chat=(out[5]||[]).slice().reverse();const notes=out[6]||[];
  let h='<div class="udh">ПРОФИЛЬ · '+escH(u.email||'')+'<button class="btn mute udclose">ЗАКРЫТЬ</button></div>';
  h+='<div class="note">uid '+(uid||'—')+(u.created?' · регистрация: '+String(u.created).slice(0,10).split('-').reverse().join('.'):'')+'</div>';
  h+='<div class="udh">◆ АНКЕТА</div>';
  if(prof){
    const rows=[['Имя / бренд',prof.brand],['Город / регион',prof.city],['Сфера деятельности',prof.sphere],['Сайт',prof.site],['Запрос 1',prof.q1],['Запрос 2',prof.q2],['Запрос 3',prof.q3],['Цель',prof.goal],['Что уже пробовал(а)',prof.tried],['Комментарий',prof.note]];
    let got=false;
    rows.forEach(function(r){if(r[1]){got=true;h+='<div class="udline"><b>'+escH(r[0])+':</b> '+escH(r[1])+'</div>'}});
    if((prof.ch||[]).length){got=true;h+='<div class="udline"><b>Где важна видимость:</b> '+prof.ch.map(function(c){return '<span class="chip">'+escH(c)+'</span>'}).join(' ')+'</div>'}
    if(prof.updated_at)h+='<div class="note">обновлено: '+dt(prof.updated_at)+'</div>';
    if(!got)h+='<div class="sp">Анкета есть, но все поля пустые.</div>';
  }else h+='<div class="sp">Анкеты пока нет. В базу попадают анкеты, сохранённые в кабинете ПОСЛЕ обновления, — попросите клиента заполнить и сохранить анкету заново.</div>';
  h+='<div class="udh">◆ ЗАКАЗЫ УСЛУГ ('+orders.length+')</div>';
  if(orders.length){orders.forEach(function(o){h+='<div class="udline"><span style="color:'+stCol(o.status)+';font-weight:700">['+stLab(o.status)+']</span> '+escH(o.service_name||'услуга')+' · '+(o.amount?o.amount+' ₽ · ':'')+dt(o.created_at)+'</div>'})}else h+='<div class="sp">Заявок на услуги нет.</div>';
  h+='<div class="udh">◆ ЦИФРОВЫЕ ПОКУПКИ ('+digs.length+')</div>';
  if(digs.length){digs.forEach(function(o){h+='<div class="udline"><span style="color:'+stCol(o.status)+';font-weight:700">['+stLab(o.status)+']</span> '+escH(o.product_name||o.product_id||'')+' · '+(o.amount?o.amount+' ₽ · ':'')+dt(o.created_at)+'</div>'})}else h+='<div class="sp">Цифровых покупок нет.</div>';
  h+='<div class="udh">◆ ОТЧЁТЫ ('+reps.length+')</div>';
  if(reps.length){reps.forEach(function(x){h+='<div class="udline">▸ '+escH(x.name||'документ')+' · '+(x.date||dt(x.created_at))+'</div>'})}else h+='<div class="sp">Отчётов нет.</div>';
  h+='<div class="udh">◆ ИЗБРАННОЕ ('+favs.length+')</div>';
  if(favs.length){favs.forEach(function(x){h+='<div class="udline">♡ '+escH(x.title||x.url)+' <span class="note">· '+dt(x.created_at)+'</span></div>'})}else h+='<div class="sp">Отметок «в избранное» нет. Синхронизируются отметки, сделанные ПОСЛЕ обновления кнопки на страницах.</div>';
  h+='<div class="udh">◆ ЧАТ С АССИСТЕНТОМ ('+chat.length+')</div>';
  if(chat.length){
    chat.forEach(function(m){
      const who=m.role==='user'?'<span class="who">Клиент:</span>':'<span class="who">Лаборант:</span>';
      const t=String(m.text||'');
      h+='<div class="udmsg"><span class="tm">'+dt(m.created_at)+(m.page?' · '+escH(m.page):'')+'</span> '+who+' '+escH(t.slice(0,300))+(t.length>300?' …':'')+'</div>';
    });
    if(chat.length>=40)h+='<div class="note">Показаны последние 40 сообщений.</div>';
  }else h+='<div class="sp">Запросов к ассистенту пока нет. Логируются вопросы клиентов, вошедших в кабинет после обновления виджета.</div>';
  h+='<div class="udh">◆ ЗАМЕТКИ О КЛИЕНТЕ ('+notes.length+')</div>';
  h+='<div id="notes-list">'+(notes.length?notes.map(function(n){return '<div class="udmsg"><span class="tm">'+dt(n.created_at)+'</span> '+escH(n.body)+'</div>'}).join(''):'<div class="sp">Заметок нет.</div>')+'</div>';
  h+='<div class="row" style="margin-top:6px"><input id="crm-note-in" placeholder="заметка: договорённости, контекст, следующий шаг" style="flex:1;min-width:220px"><button class="btn gold" id="crm-note-add">ЗАПИСАТЬ</button></div>';
  d2.innerHTML=h;
  const cl=d2.querySelector('.udclose');if(cl)cl.onclick=function(){d2.remove()};
  const nb=d2.querySelector('#crm-note-add');
  if(nb)nb.onclick=async function(){
    const ta=d2.querySelector('#crm-note-in');const body=(ta&&ta.value||'').trim();
    if(!body){toast('Пустая заметка');return}
    try{await api('/rest/v1/crm_notes','POST',{user_id:uid||null,email:em,body:body});toast('Заметка записана');
      const r=await api('/rest/v1/crm_notes?or='+orb+'&order=created_at.desc&select=id,body,created_at');
      const nl=d2.querySelector('#notes-list');
      if(nl)nl.innerHTML=(r.length?r.map(function(n){return '<div class="udmsg"><span class="tm">'+dt(n.created_at)+'</span> '+escH(n.body)+'</div>'}).join(''):'');
      if(ta)ta.value='';
    }catch(e){toast('Не вышло: '+e.message)}
  };
}
(function init(){const s=loadS();if(s&&s.token){TOKEN=s.token;UID=s.uid;EMAIL=s.email;start()}})();
