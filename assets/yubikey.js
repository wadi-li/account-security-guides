(function () {
  'use strict';
  var data = window.KEY_DATA;
  if (!data) return;
  function el(id) { return document.getElementById(id); }
  function cell(row, value, tag) {
    var c = document.createElement(tag || 'td');
    c.textContent = value;
    row.appendChild(c);
    return c;
  }
  var labels = {y:'Да', p:'С ограничениями', n:'Нет', u:'Нет данных'};
  function models() {
    var body=el('key-models'), q=el('key-model-search').value.trim().toLowerCase();
    body.textContent='';
    data.models.filter(function(m){return m.name.toLowerCase().includes(q)}).forEach(function(m){
      var r=document.createElement('tr');
      cell(r,m.name,'th').scope='row'; cell(r,m.port);
      cell(r,m.kind==='5'?'FIDO2, U2F, OATH, OTP, PIV, OpenPGP, HMAC':m.kind==='b'?'FIDO2, U2F; набор зависит от Edition':'FIDO2, U2F');
      cell(r,m.kind==='f'?'Да, зависит от версии':m.kind==='b'?'25 / 100 по прошивке':'25 / 100 по прошивке');
      cell(r,m.note+(m.kind==='b'?' · Биометрия':''));
      body.appendChild(r);
    });
  }
  function services() {
    var body=el('key-services'), q=el('key-service-search').value.trim().toLowerCase(), f=el('key-filter').value, count=0;
    body.textContent='';
    data.services.filter(function(s){return s.name.toLowerCase().includes(q)&&(f==='all'||s.states.includes(f))}).forEach(function(s){
      count++;
      var r=document.createElement('tr');
      cell(r,s.name,'th').scope='row';
      s.states.forEach(function(state){
        var c=cell(r,''), b=document.createElement('span');
        b.className='dot '+state; b.textContent=labels[state]; c.appendChild(b);
      });
      var c=cell(r,s.note+' '), a=document.createElement('a');
      a.href=s.url; a.textContent='Официальная справка'; c.appendChild(a);
      (s.links||[]).forEach(function(link){
        c.appendChild(document.createTextNode(' · '));
        var extra=document.createElement('a');extra.textContent=link[0];extra.href=link[1];c.appendChild(extra);
      });
      body.appendChild(r);
    });
    el('key-count').textContent='Найдено сервисов: '+count+' из '+data.services.length;
  }
  function option(select, value, label) {
    var o=document.createElement('option'); o.value=value; o.textContent=label; select.appendChild(o);
  }
  data.models.forEach(function(m){option(el('key-model-select'),m.name,m.name)});
  data.services.forEach(function(s){option(el('key-service-select'),s.name,s.name)});
  var errors=['Ключ не определяется','NFC не работает','USB-ключ не определяется','Предлагается только Samsung Pass','Предлагается только Google Password Manager','Нет выбора внешнего ключа','Ошибка FIDO2 PIN','Регистрация не проходит','Ключ зарегистрирован, вход невозможен','Исчерпана ёмкость','Приложение не поддерживает аппаратный ключ'];
  errors.forEach(function(e,i){option(el('key-error'),String(i),e)});
  function diagnose(v) {
    var m=data.models.find(function(x){return x.name===v.model});
    var s=data.services.find(function(x){return x.name===v.service});
    var steps=[];
    if(v.transport==='NFC' && m && !m.port.includes('NFC')) steps.push('Эта модель не имеет NFC. Используйте подходящий USB-разъём.');
    if(v.transport==='NFC') steps.push('Включите NFC, снимите чехол и удерживайте ключ у антенны до подтверждения.');
    else steps.push('Проверьте разъём и кабель передачи данных. Для USB-A на телефоне используйте OTG-переходник.');
    if(v.os==='Android') {
      if(v.android==='До 14') steps.push('Выбор стороннего поставщика Credential Manager требует Android 14 или новее.');
      if(v.provider==='YubiKey Passkey Enabler') steps.push('Проверьте Android 14+, разрешение поставщика и совместимость приложения с WebAuthn.');
      if(v.oneui==='До 8.5') steps.push('Названия меню One UI могут отличаться. Найдите «Ключи доступа» через поиск настроек.');
    }
    var advice=[
      'Подключите ключ к другому порту или устройству и проверьте его в Yubico Authenticator, если модель поддерживается.',
      'Проверьте NFC и поддержку NFC у модели. Попробуйте USB.',
      'Проверьте OTG и другой USB-порт. Проверьте ключ на компьютере.',
      'В системном диалоге откройте «Другой способ». Проверьте список поставщиков ключей.',
      'Откройте «Другой способ» и выберите ключ безопасности. Включение поставщика само по себе не регистрирует ключ.',
      'Проверьте официальную справку сервиса и попробуйте браузер. Внешний ключ может быть недоступен.',
      'Прекратите повторные попытки PIN. Используйте запасной вход. PIN ключа отличается от PIN телефона.',
      'Проверьте адрес сайта, поддержку WebAuthn и наличие свободного места. Повторите регистрацию в поддерживаемом браузере.',
      'Проверьте аккаунт, домен и выбранный ключ. Убедитесь, что запись ещё зарегистрирована на сайте.',
      'Проверьте список обнаруживаемых записей в Yubico Authenticator. Удаляйте только проверенные ненужные записи после проверки запасного входа.',
      'Проверьте документацию приложения. Попробуйте официальный сайт и уточните поддержку аппаратных ключей.'
    ];
    steps.push(advice[Number(v.error)]);
    if(v.error==='9' && m && m.kind!=='f') steps.push(v.firmware==='До 5.7'?'Для серии 5 и Bio проверьте лимит 25 записей на старых прошивках.':'Для серии 5 и Bio на 5.7+ доступно до 100 записей. Проверьте версию и фактическое заполнение.');
    if(v.os==='Linux' && v.transport==='USB') steps.push('Проверьте правила udev для доступа браузера к FIDO HID.');
    if(v.os==='iOS' && v.model==='YubiKey 5Ci') steps.push('Для Lightning проверьте поддержку конкретного приложения.');
    if(s && s.states[0]==='n') steps.push('Для выбранного сервиса внешний FIDO2 не поддерживается по текущей таблице.');
    if(s && v.auth==='TOTP' && s.states[4]==='n') steps.push('В таблице TOTP для этого сервиса не предусмотрен.');

    if(v.auth==='TOTP' && m && m.kind==='f') steps.push('Security Key не поддерживает OATH-TOTP. Используйте совместимый аутентификатор.');
    if(v.auth==='U2F') steps.push('U2F обычно применяется после пароля. Проверьте, что сервис разрешает этот способ.');
    if(s && s.states[0]==='u') steps.push('Поддержка внешнего FIDO2 для этого сервиса не подтверждена. Проверьте официальную справку.');
    steps.push('Сохраните рабочую сессию и проверьте запасной способ входа до удаления записей. Сброс FIDO2 удаляет записи необратимо.');
    return steps;
  }
  var diagnostic=el('key-diagnostic');
  var fields=['model','firmware','os','android','oneui','transport','service','auth','provider','error'];
  try {
    var saved=JSON.parse(localStorage.getItem('asg-key-settings')||'{}');
    fields.forEach(function(k){var f=diagnostic.elements.namedItem(k);if(f && Array.from(f.options).some(function(o){return o.value===saved[k]})) f.value=saved[k]});
  } catch(e) {}
  diagnostic.addEventListener('change',function(){
    try {
      var settings={}; fields.forEach(function(k){settings[k]=diagnostic.elements.namedItem(k).value});
      localStorage.setItem('asg-key-settings',JSON.stringify(settings));
    } catch(e) {}
  });
  diagnostic.addEventListener('submit',function(e){
    e.preventDefault();
    var form=new FormData(e.currentTarget), v=Object.fromEntries(form.entries()), out=el('key-result');
    out.textContent=''; out.hidden=false;
    var h=document.createElement('h4'); h.textContent='Вероятные причины и действия'; out.appendChild(h);
    var list=document.createElement('ol');
    diagnose(v).forEach(function(t){var li=document.createElement('li');li.textContent=t;list.appendChild(li)});
    out.appendChild(list);
  });
  el('key-browser-check').addEventListener('click',async function(){
    var out=el('key-browser-result'), result=['Защищённый контекст: '+(window.isSecureContext?'да':'нет'),
      'WebAuthn: '+(typeof PublicKeyCredential!=='undefined'?'доступен':'недоступен')];
    if(typeof PublicKeyCredential!=='undefined' && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable){
      try { result.push('Встроенный аутентификатор: '+(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()?'доступен':'недоступен')); }
      catch(e){result.push('Встроенный аутентификатор: проверка недоступна');}
    }
    out.textContent=result.join(' · ')+'. Наличие внешнего ключа и поставщика Credential Manager не проверяется.';
  });
  el('key-copy').addEventListener('click',async function(){
    var text=Array.from(el('yubikey').querySelectorAll('details')).map(function(d){return d.innerText}).join('\n\n');
    try {await navigator.clipboard.writeText(text);el('key-action-status').textContent='Инструкции скопированы.';}
    catch(e){el('key-action-status').textContent='Буфер обмена недоступен в этом контексте. Выделите текст инструкций вручную.';}
  });
  el('key-print').addEventListener('click',function(){
    var ds=Array.from(el('yubikey').querySelectorAll('details')), old=ds.map(function(d){return d.open});
    ds.forEach(function(d){d.open=true});
    window.print();
    ds.forEach(function(d,i){d.open=old[i]});
  });
  el('key-model-search').addEventListener('input',models);
  el('key-service-search').addEventListener('input',services);
  el('key-filter').addEventListener('change',services);
  models(); services();
  if(typeof module!=='undefined' && module.exports) module.exports={diagnose:diagnose};
})();
