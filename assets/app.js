(function(){
  var root=document.documentElement;
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},
             set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

  /* theme */
  var themeBtn=document.getElementById('themeBtn');
  function paintTheme(){
    var d=root.getAttribute('data-theme')==='dark';
    themeBtn.querySelector('use').setAttribute('href',d?'#i-sun':'#i-moon');
    themeBtn.setAttribute('aria-label',d?'Светлая тема':'Тёмная тема');
  }
  themeBtn.addEventListener('click',function(){
    var t=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',t);store.set('asg-theme',t);paintTheme();
  });
  paintTheme();

  /* mobile menu */
  var nav=document.getElementById('nav'),mb=document.getElementById('menuBtn');
  mb.addEventListener('click',function(){var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
  nav.addEventListener('click',function(e){if(e.target.tagName==='A'){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')}});

  /* active nav link */
  var links=[].slice.call(nav.querySelectorAll('a'));
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting){links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)})}
    })},{rootMargin:'-45% 0px -50% 0px'});
    links.forEach(function(a){var s=document.querySelector(a.getAttribute('href'));if(s)io.observe(s)});
  }

  /* guides */
  var G=window.GUIDES; if(!G) return;
  var ICONS=['i-shield','i-paper','i-key'];
  var NAMES={microsoft:'Microsoft',google:'Google',ubuntu:'Ubuntu'};
  function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function md(s){return esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')}
  function load(id){try{return JSON.parse(store.get('asg-'+id)||'{}')}catch(e){return {}}}
  function save(id,o){store.set('asg-'+id,JSON.stringify(o))}

  var tabs=document.getElementById('tabs'),panel=document.getElementById('guide');
  G.packages.forEach(function(p,i){
    var b=document.createElement('button');
    b.className='tab';b.setAttribute('role','tab');b.id='tab-'+p.id;b.dataset.id=p.id;
    b.innerHTML=NAMES[p.id]+'<span class="v">v'+p.version+'</span>';
    b.addEventListener('click',function(){show(p.id)});
    tabs.appendChild(b);
  });

  function levelMeter(name,j){
    var alt=/SMS/.test(name);
    var n=alt?0:j+1, h='<span class="meter" aria-hidden="true">';
    for(var k=0;k<3;k++)h+='<i class="'+(k<n||alt?'f':'')+'"></i>';
    return {html:h+'</span>',alt:alt};
  }

  function show(id){
    var p=G.packages.filter(function(x){return x.id===id})[0];
    [].forEach.call(tabs.children,function(b){b.setAttribute('aria-selected',b.dataset.id===id)});
    panel.setAttribute('aria-labelledby','tab-'+id);
    store.set('asg-tab',id);
    var st=load(id),total=0;
    var h='<div class="guide-head"><div><h3>'+esc(p.title)+'</h3><p class="muted small" style="margin:0">'+esc(p.subtitle)+' · версия '+p.version+' от '+p.dateRu+'</p></div>'+
      '<div class="progress"><div class="bar"><i id="pbar"></i></div><div class="t"><span id="ptext"></span><button type="button" id="preset">Сбросить отметки</button></div></div></div>'+
      '<p class="scope">'+md(p.scope)+'</p>';
    p.sections.forEach(function(s,si){
      var parts=s.title.split('. '),num=parts.shift(),name=parts.join('. ');
      var cnt=0;s.levels.forEach(function(l){cnt+=l.items.length});
      h+='<details class="sec"'+(si===0?' open':'')+'><summary><span class="ico"><svg aria-hidden="true"><use href="#'+ICONS[si]+'"/></svg></span>'+
         '<span>'+esc(name)+'<span class="sub">'+esc(num)+(si===0?' · лицевая сторона памятки':' · оборот памятки')+'</span></span>'+
         '<span class="cnt" data-sec="'+si+'"></span><svg class="chev" aria-hidden="true"><use href="#i-chev"/></svg></summary><div class="sec-body">';
      s.levels.forEach(function(l,li){
        var m=levelMeter(l.name,li);
        h+='<div class="lvl"><h4'+(m.alt?' class="alt"':'')+'>'+m.html+esc(l.name)+'</h4>';
        l.items.forEach(function(it,ii){
          var k=si+'-'+li+'-'+ii;total++;
          h+='<label class="chk"><input type="checkbox" data-k="'+k+'" data-sec="'+si+'"'+(st[k]?' checked':'')+'><span>'+md(it)+'</span></label>';
        });
        h+='</div>';
      });
      h+='</div></details>';
    });
    h+='<div class="guide-foot"><a class="btn" href="'+p.files.pdf+'" download><svg width="18" height="18" aria-hidden="true"><use href="#i-dl"/></svg>PDF для печати</a>'+
       '<a class="btn" href="'+p.files.docx+'" download>Word</a><a class="btn" href="'+p.files.md+'" download>Markdown</a></div>';
    h+='<details class="srcs"><summary>Источники и история версий</summary><ul>';
    p.sources.forEach(function(s){h+='<li><a href="'+esc(s.url)+'" rel="noopener">'+esc(s.name)+'</a></li>'});
    h+='</ul><ul>';
    p.changelog.forEach(function(c){h+='<li><b>v'+esc(c.v)+'</b> · '+esc(c.d)+' — '+md(c.t)+'</li>'});
    h+='</ul></details>';
    panel.innerHTML=h;

    function refresh(){
      var boxes=panel.querySelectorAll('input[type=checkbox]'),done=0,per={};
      [].forEach.call(boxes,function(b){var s=b.dataset.sec;per[s]=per[s]||[0,0];per[s][1]++;if(b.checked){done++;per[s][0]++}});
      document.getElementById('pbar').style.width=(total?done/total*100:0)+'%';
      document.getElementById('ptext').textContent='Выполнено '+done+' из '+total;
      [].forEach.call(panel.querySelectorAll('.cnt'),function(c){var v=per[c.dataset.sec];c.textContent=v[0]+' / '+v[1]});
    }
    cur={id:id,refresh:refresh};
    document.getElementById('preset').addEventListener('click',function(){
      save(id,{});[].forEach.call(panel.querySelectorAll('input[type=checkbox]'),function(b){b.checked=false});refresh();
    });
    refresh();
  }
  var cur=null;
  panel.addEventListener('change',function(e){
    if(cur&&e.target.dataset.k){var o=load(cur.id);if(e.target.checked)o[e.target.dataset.k]=1;else delete o[e.target.dataset.k];save(cur.id,o);cur.refresh()}
  });
  var first=store.get('asg-tab');
  show(G.packages.some(function(p){return p.id===first})?first:G.packages[0].id);

  /* downloads */
  var dl=document.getElementById('dl'),h='';
  G.packages.forEach(function(p){
    h+='<div class="dlc"><h3>'+NAMES[p.id]+' <small>v'+p.version+'</small></h3><p class="muted small" style="margin:0">'+esc(p.subtitle)+'</p><ul>'+
      '<li><a href="'+p.files.pdf+'" download><span class="ext">PDF</span>Памятка A4, 2 стороны</a></li>'+
      '<li><a href="'+p.files.docx+'" download><span class="ext">DOCX</span>Редактируемый Word</a></li>'+
      '<li><a href="'+p.files.md+'" download><span class="ext">MD</span>Markdown</a></li></ul></div>';
  });
  dl.innerHTML=h;
})();
