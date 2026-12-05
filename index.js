/* Public catalogue. Telegram is a UI bridge, never proof of identity. */
(() => {
  'use strict';
  const root=document.documentElement,app=document.getElementById('app');
  let bridge=null,catalogScroll=0,previousRoute='',installedBridge=null;
  const data=window.catalogData;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function link(text,href,cls='button'){const a=el('a',cls,text);a.href=href;return a;}
  function back(){location.hash=location.hash.startsWith('#course/')?'training':'';}
  function contrast(a,b){
    const luminance=hex=>{
      let h=hex.trim().slice(1);if(h.length===3)h=h.split('').map(c=>c+c).join('');
      const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      return c.reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    };
    const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  function readablePalette(){
    const get=name=>getComputedStyle(root).getPropertyValue(name).trim();
    const choose=(preferred,backgrounds)=>{
      const candidates=[preferred,'#000000','#ffffff'];
      const score=color=>Math.min(...backgrounds.map(bg=>contrast(color,bg)));
      return candidates.find(c=>score(c)>=4.5)||candidates.sort((a,b)=>score(b)-score(a))[0];
    };
    let backgrounds=[get('--bg'),get('--surface')];
    // If a custom theme mixes very different surfaces, keep the main background
    // and use it for cards too, so one readable text colour is possible.
    if(Math.max(...['#000000','#ffffff'].map(c=>Math.min(...backgrounds.map(bg=>contrast(c,bg)))))<4.5){
      root.style.setProperty('--surface',backgrounds[0]);backgrounds=[backgrounds[0]];
    }
    root.style.setProperty('--soft',get('--surface'));
    root.style.setProperty('--text',choose(get('--text'),backgrounds));
    root.style.setProperty('--muted',choose(get('--muted'),backgrounds));
    root.style.setProperty('--on-accent',choose(get('--on-accent'),[get('--accent')]));
    root.style.setProperty('--link',choose(get('--accent'),backgrounds));
  }
  function syncTheme(){
    if(!bridge)return;
    root.dataset.theme=bridge.colorScheme==='dark'?'dark':'light';
    const names={bg_color:'--bg',secondary_bg_color:'--surface',text_color:'--text',hint_color:'--muted',button_color:'--accent',button_text_color:'--on-accent'};
    for(const [key,name] of Object.entries(names)){
      const value=bridge.themeParams?.[key];root.style.removeProperty(name);
      if(typeof value==='string'&&/^#[\da-f]{6}$/i.test(value))root.style.setProperty(name,value);
    }
    readablePalette();
    syncSafeArea();
  }
  function syncSafeArea(){
    const px=v=>Number.isFinite(v)?Math.min(200,Math.max(0,v)):0;
    for(const edge of ['top','bottom','left','right'])root.style.setProperty('--safe-'+edge,(px(bridge?.safeAreaInset?.[edge])+px(bridge?.contentSafeAreaInset?.[edge]))+'px');
  }
  function currentRoute(){
    const fragment=location.hash.slice(1);
    // Telegram launch parameters share the URL fragment with our routes.
    // Keep the fragment intact: the asynchronous SDK still needs to read it.
    if(/^tgWebApp[A-Za-z0-9_]*=/.test(fragment))return '';
    return fragment;
  }
  function syncBack(){if(bridge?.BackButton){if(currentRoute())bridge.BackButton.show();else bridge.BackButton.hide();}}
  function setupTelegram(){
    const candidate=window.Telegram?.WebApp;
    // Presence is used only to select UI integration; no authorization is granted.
    if(!candidate?.initData||candidate===installedBridge)return;
    installedBridge=bridge=candidate;
    try{
      syncTheme();bridge.ready?.();bridge.expand?.();
      bridge.onEvent?.('themeChanged',syncTheme);
      bridge.onEvent?.('safeAreaChanged',syncSafeArea);
      bridge.onEvent?.('contentSafeAreaChanged',syncSafeArea);
      bridge.BackButton?.onClick(back);syncBack();
    }catch{bridge=null;root.removeAttribute('data-theme');for(const n of ['--bg','--surface','--text','--muted','--accent','--on-accent','--soft','--link'])root.style.removeProperty(n);}
  }
  function message(service){return service?.kind==='course'?'Здравствуйте, Татьяна! Хочу узнать об обучении «'+service.name+'». Подскажите, пожалуйста, программу, условия и ближайшие даты':service?.online?'Здравствуйте, Татьяна! Хочу договориться об онлайн-консультации':service?'Здравствуйте, Татьяна! Хочу записаться на услугу «'+service.name+'». Подскажите, пожалуйста, свободное время':'Здравствуйте, Татьяна! Хочу уточнить услугу и договориться о приёме';}
  function wireExternal(a,url,telegram=false){
    a.target='_blank';a.rel='noopener noreferrer';
    a.addEventListener('click',event=>{
      if(!bridge)return;
      try{const method=telegram?'openTelegramLink':'openLink';if(typeof bridge[method]==='function'){bridge[method](url);event.preventDefault();}}catch{/* Native link remains as fallback. */}
    });
    return a;
  }
  function socialLinks(){
    const box=el('section','social-links');box.append(el('h3','','Социальные сети'));
    for(const [title,url] of [['Instagram — @tatiana_bugrimova',data.contact.instagram],['ВКонтакте — tatiana_bugrimova',data.contact.vk]]){
      if(url)box.append(wireExternal(link(title,url,'text-link'),url));
    }
    box.append(el('p','notice','Ссылки открывают внешние профили. Сообщения отправляете вы сами.'));
    return box;
  }
  function contacts(service){
    const c=data.contact,box=el('div','actions'),text=encodeURIComponent(message(service));
    for(const [channel,title,url,style] of [
      ['whatsapp','Написать в WhatsApp','https://wa.me/'+c.digits+'?text='+text,'button primary'],
      ['telegram','Написать в Telegram','https://t.me/'+c.telegram+'?text='+text,'button'],
      ['phone','Позвонить','tel:+'+c.digits,'button']]){
      const a=link(title,url,style);a.dataset.channel=channel;
      if(channel!=='phone')wireExternal(a,url,channel==='telegram');
      box.append(a);
    }
    return box;
  }
  function heading(kicker,title,lead){const hero=el('section','hero');const eyebrow=el('p','eyebrow');eyebrow.append(el('span','dot'),document.createTextNode(kicker));hero.append(eyebrow,el('h1','',title));if(lead)hero.append(el('p','lead',lead));return hero;}
  function reserveContact(){const box=el('div','contact-line','Можно связаться напрямую:');box.append(link(data.contact.phone,'tel:+'+data.contact.digits,'text-link'),link('@'+data.contact.telegram,'https://t.me/'+data.contact.telegram,'text-link'));return box;}
  function catalogue(){
    const fragment=document.createDocumentFragment();fragment.append(heading('ПиП · Балашиха','Педикюр и подология','Разберёмся, что беспокоит ваши стопы, и подберём подходящую помощь.'));
    const address=el('section','address-card');address.append(el('span','eyebrow','Адрес кабинета'),link(data.contact.address,'#contacts','text-link'));fragment.append(address);
    const training=el('section','help training-entry');
    training.append(el('h2','','Обучение для мастеров'),el('p','','SMART 2.0 · IZI · SMART 2.0 + IZI · SMARTICURE · Виникюр'),link('Посмотреть обучение','#training','button'));
    fragment.append(training);
    const label=el('div','section-label');label.append(el('span','','Услуги кабинета'),el('span','count',String(data.services.length)));fragment.append(label);
    const grid=el('div','grid');
    for(const service of data.services){const card=el('button','service-card');card.type='button';card.dataset.service=service.id;card.setAttribute('aria-label',service.name+' — подробнее');const bottom=el('span','card-bottom');bottom.append(el('span','card-price'+(service.price?'':' unknown'),service.price||'Стоимость уточните у Татьяны'),el('span','card-link','Подробнее ↗'));card.append(el('span','card-label',service.label),el('span','card-title',service.name),el('span','card-description',service.short),bottom);card.addEventListener('click',()=>{catalogScroll=scrollY;location.hash='service/'+service.id;});grid.append(card);}
    if(!data.services.length)grid.append(el('p','','Услуги пока не добавлены. Уточните информацию у Татьяны.'));
    fragment.append(grid);
    const help=el('section','help');help.append(el('h2','','Не знаете, что выбрать?'),el('p','','Напишите Татьяне — она подскажет. Время приёма согласуем лично, в переписке или по телефону.'),contacts(),el('p','notice','WhatsApp откроется отдельно. В Telegram вы перейдёте в личный чат Татьяны. Сообщение отправляете вы сами.'),link('Контакты и как записаться →','#contacts','text-link contacts-link'));fragment.append(help);return fragment;
  }
  function serviceView(service){
    const fragment=document.createDocumentFragment();fragment.append(link('← Назад к услугам','#','back'));
    if(!service){fragment.append(heading('Каталог','Услуга не найдена','Эта услуга недоступна в каталоге.'),link('К услугам','#'),contacts());return fragment;}
    const grid=el('div','detail-grid'),content=el('section','detail-content');content.append(el('p','eyebrow',service.label),el('h1','',service.name),el('p','lead',service.description));
    if(service.includes.length){content.append(el('h2','','Что входит'));const list=el('ul');for(const item of service.includes)list.append(el('li','',item));content.append(list);}
    if(service.steps?.length){
      content.append(el('h2','','Как проходит изготовление'));
      const list=el('ol','process-steps');for(const step of service.steps)list.append(el('li','',step));content.append(list);
    }
    const photos=(service.photoIds||[]).map(id=>[...data.media.portfolio,...data.media.closeups].find(item=>item.id===id)).filter(Boolean);
    if(photos.length){const gallery=service.id==='veneers'?photoCarousel(photos):photoGrid(photos);gallery.classList.add('service-gallery');content.append(el('h2','','Фотографии'),gallery);}
    content.append(el('h2','','Как договориться о приёме'),el('p','muted',service.online?'Консультация проходит в WhatsApp. Время и подробности согласуем в переписке.':'Напишите, в какие дни вам удобно прийти. Татьяна посмотрит свою запись и предложит время.'));
    const panel=el('aside','panel');panel.append(el('span','price-label','Стоимость'),el('p','price',service.price||'Стоимость уточните у Татьяны'),el('p','muted',service.note),contacts(service),el('p','notice','Сообщение отправляете вы сами. Открытие чата не означает подтверждённую запись.'),reserveContact());grid.append(content,panel);fragment.append(grid);return fragment;
  }
  function contactView(){const fragment=document.createDocumentFragment();fragment.append(link('← К услугам','#','back'));const box=el('section','contacts-layout');box.append(heading('Будем на связи','Контакты и запись','Напишите, какая услуга вам нужна и в какие дни удобно прийти. Татьяна предложит время. Также можно позвонить.'));const panel=el('div','panel');panel.append(el('h2','','Подологический кабинет «ПиП»'),el('p','muted',data.contact.name+' — ваш подолог в Балашихе'));for(const [title,value] of [['Кабинет',data.contact.address],['WhatsApp и телефон',data.contact.phone],['Личный Telegram','@'+data.contact.telegram]]){const b=el('div','contact-block');b.append(el('strong','',title),el('p','',value));panel.append(b);}panel.append(contacts(),el('p','notice','Время согласуется лично. Каталог не бронирует приём автоматически.'),socialLinks());box.append(panel);fragment.append(box);return fragment;}
  function photograph(item,cls='',eager=false){
    const image=el('img',cls);image.src=item.src;image.alt=item.caption;
    image.width=item.width;image.height=item.height;image.loading=eager?'eager':'lazy';image.decoding='async';
    return image;
  }
  function photoGrid(items){
    const grid=el('div','portfolio-grid');
    for(const item of items){const figure=el('figure','photo-card');figure.append(photograph(item),el('figcaption','',item.caption));grid.append(figure);}
    return grid;
  }
  function photoCarousel(items){
    const box=el('section','photo-carousel');box.setAttribute('aria-label','Примеры покрытия винирами');
    const figure=el('figure','photo-card'),image=photograph(items[0],'',true),caption=el('figcaption','',items[0].caption);
    figure.append(image,caption);
    const controls=el('div','carousel-controls'),previous=el('button','button','← Назад'),next=el('button','button','Далее →'),counter=el('span','carousel-counter');
    previous.type=next.type='button';previous.setAttribute('aria-label','Предыдущее фото');next.setAttribute('aria-label','Следующее фото');counter.setAttribute('aria-live','polite');
    let index=0;
    function show(value){index=(value+items.length)%items.length;const item=items[index];image.src=item.src;image.alt=item.caption;image.width=item.width;image.height=item.height;caption.textContent=item.caption;counter.textContent=(index+1)+' / '+items.length;}
    previous.addEventListener('click',()=>show(index-1));next.addEventListener('click',()=>show(index+1));
    controls.append(previous,counter,next);box.append(figure,controls);show(0);return box;
  }
  function aboutView(){
    const fragment=document.createDocumentFragment();
    fragment.append(link('← Назад к каталогу','#','back'));
    fragment.append(heading('Подологический кабинет «ПиП»','Татьяна Бугримова','Ваш подолог в Балашихе'));
    const layout=el('div','about-layout');layout.append(photograph(data.media.portrait,'about-photo',true));
    const box=el('section','panel');
    box.append(el('h2','','Знакомство'),el('p','','Я веду подологический кабинет «ПиП» в Балашихе и помогаю решать проблемы стоп и ногтей, которые вас беспокоят.'),el('p','','Выполняю подологический педикюр, работаю с вросшими ногтями, подбираю коррекционные системы и изготавливаю кинезиостельки.'),el('p','','Объясняю каждый этап процедуры и даю рекомендации по домашнему уходу за стопами и ногтями.'),contacts(),link('Контакты и как записаться →','#contacts','text-link'));
    layout.append(box);fragment.append(layout);return fragment;
  }
  function portfolioView(){
    const fragment=document.createDocumentFragment();
    fragment.append(link('← Назад к каталогу','#','back'));
    fragment.append(heading('ПиП · Примеры работ','Портфолио'));
    fragment.append(el('p','lead','Покрытия, уход и рабочие моменты из кабинета «ПиП».'),photoGrid(data.media.portfolio));
    const details=el('details','clinical-gallery panel');const summary=el('summary','','Крупные планы обработки ногтей');
    details.append(summary,el('p','notice','Внутри — фотографии ногтей и процесса обработки крупным планом.'),photoGrid(data.media.closeups));
    fragment.append(details);
    const box=el('section','help');box.append(el('h2','','Обсудим ваш запрос'),el('p','muted','Фотографии показывают отдельные работы и этапы процедуры. Подходящий вариант ухода обсуждаем лично.'),link('Посмотреть услуги','#','button'),contacts());
    fragment.append(box);return fragment;
  }
  function trainingConditions(){
    const box=el('section','help training-conditions');box.append(el('h2','','Как проходит обучение'));
    for(const text of [...data.training.format,...data.training.terms])box.append(el('p','muted',text));
    return box;
  }
  function trainingView(){
    const fragment=document.createDocumentFragment();
    fragment.append(link('← Назад к каталогу','#','back'));
    fragment.append(heading('Для мастеров','Обучение','Выберите направление. Программу, подходящий вариант и даты обсудим лично.'));
    const grid=el('div','grid');
    for(const course of data.training.courses){
      const card=el('button','service-card course-card');card.type='button';card.dataset.course=course.id;card.setAttribute('aria-label',course.name+' — об обучении');
      const bottom=el('span','card-bottom');bottom.append(el('span','card-price',course.price),el('span','card-link','Подробнее ↗'));
      card.append(el('span','card-label','Обучение для мастеров'),el('span','card-title',course.name),el('span','card-description',course.short),bottom);
      card.addEventListener('click',()=>{location.hash='course/'+course.id;});grid.append(card);
    }
    fragment.append(grid,trainingConditions());return fragment;
  }
  function courseView(course){
    const fragment=document.createDocumentFragment();fragment.append(link('← К направлениям обучения','#training','back'));
    if(!course){fragment.append(heading('Обучение','Курс не найден','Вернитесь к направлениям обучения или свяжитесь с Татьяной.'),contacts());return fragment;}
    fragment.append(heading('Обучение для мастеров',course.name,course.short));
    const grid=el('div','detail-grid'),content=el('section','detail-content');content.append(el('h2','','Стоимость обучения'));
    const prices=el('dl','course-prices');
    for(const [condition,price] of course.prices){const row=el('div');row.append(el('dt','',condition),el('dd','',price));prices.append(row);}
    content.append(prices);
    if(course.gift){content.append(el('h2','','Подарочный комплект'));const list=el('ul');for(const item of course.gift)list.append(el('li','',item));content.append(list);}
    const panel=el('aside','panel');panel.append(el('h2','','Обсудить обучение'),el('p','muted','Расскажите Татьяне о своём предыдущем обучении. Она поможет выбрать направление и согласует даты.'),contacts(course),el('p','notice','Сообщение отправляете вы сами. Место на курсе подтверждает Татьяна в переписке.'));
    grid.append(content,panel);fragment.append(grid,trainingConditions());return fragment;
  }
  function syncTabs(route){
    const bar=document.querySelector('.tabbar');bar.hidden=false;
    const active=route==='training'||route.startsWith('course/')?'training':route==='about'?'about':route==='portfolio'?'portfolio':!route||route.startsWith('service/')?'catalogue':null;
    for(const item of bar.querySelectorAll('[data-tab]')){
      if(item.dataset.tab===active)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');
    }
  }
  function render(){
    if(!data?.contact||!Array.isArray(data.services)){
      const retry=el('button','button','Повторить');retry.type='button';retry.addEventListener('click',()=>location.reload());
      const actions=el('div','actions');actions.append(retry,link('Написать в WhatsApp','https://wa.me/79263133370'),link('Написать в Telegram','https://t.me/bugrimova_tan'),link('+7 926 313-33-70','tel:+79263133370'));
      app.replaceChildren(heading('Подологический кабинет «ПиП»','Не удалось загрузить услуги','Попробуйте ещё раз или свяжитесь с Татьяной.'),actions);return;
    }
    const route=currentRoute();
    if(!previousRoute&&route)catalogScroll=scrollY;
    app.replaceChildren(route==='training'?trainingView():route.startsWith('course/')?courseView(data.training.courses.find(c=>c.id===route.slice(7))):route==='about'?aboutView():route==='portfolio'?portfolioView():route==='contacts'?contactView():route.startsWith('service/')?serviceView(data.services.find(s=>s.id===route.slice(8))):route?serviceView(null):catalogue());
    syncTabs(route);syncBack();const was=previousRoute;previousRoute=route;
    requestAnimationFrame(()=>{scrollTo(0,route?0:catalogScroll);if(was!==route)app.querySelector('h1')?.setAttribute('tabindex','-1');if(was!==route)app.querySelector('h1')?.focus({preventScroll:true});});
  }
  // Keep catalogue position also when opening contacts from header/footer.
  document.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.getAttribute('href')?.startsWith('#')&&!currentRoute())catalogScroll=scrollY;});
  window.addEventListener('hashchange',render);
  document.getElementById('telegram-sdk')?.addEventListener('load',setupTelegram);
  setupTelegram();render();
})();
