const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || '/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try {
    const context = await browser.newContext();
    await context.route('https://telegram.org/**', r => r.fulfill({body:'',contentType:'application/javascript'}));
    // Reproduce a browser retaining old unversioned data from the 7-service build.
    const oldData=require('node:fs').readFileSync(path.join(__dirname,'../data.js'),'utf8').split('\n').filter(line=>!line.includes("id:'fraser'")&&!line.includes("id:'sample'")).join('\n');
    await context.route('**/data.js',r=>r.fulfill({body:oldData,contentType:'application/javascript'}));
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8767/');
    assert.equal(await page.locator('[data-service]').count(),10,'Ten approved service topics must render');
    assert.equal(await page.locator('.tabbar a').count(),4,'Four bottom tabs');
    assert.equal(await page.locator('.address-card a').innerText(),'Балашиха, проспект Ленина, дом 30');
    assert.equal(await page.locator('.address-card a').getAttribute('href'),'#contacts');
    for(const route of ['about','portfolio','training']){
      await page.goto('http://127.0.0.1:8767/#'+route);
      await page.getByRole('link',{name:'← Назад к каталогу',exact:true}).click();
      await page.waitForFunction(()=>document.querySelectorAll('[data-service]').length===10);
      assert.equal(await page.locator('.tabbar [aria-current="page"]').getAttribute('href'),'#');
    }
    const trainingEntry=page.locator('.training-entry');
    assert((await trainingEntry.innerText()).includes('SMART 2.0'));
    await trainingEntry.getByRole('link',{name:'Посмотреть обучение'}).click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-course]').length===5);
    await page.goBack();await page.waitForFunction(()=>document.querySelectorAll('[data-service]').length===10);
    await page.locator('[data-service="veneers"]').click();
    await page.waitForFunction(()=>document.querySelector('main h1')?.textContent==='Установка виниров SMART на ногти');
    const veneerText=await page.locator('main').innerText();
    for(const text of ['700 ₽','пантенол','Дополнительно к педикюру.'])assert(veneerText.includes(text));
    assert.equal(await page.locator('main img').count(),1,'One visible carousel photo');
    for(let i=0;i<6;i++){
      assert.equal(await page.locator('.carousel-counter').innerText(),(i+1)+' / 6');
      await page.locator('main img').evaluate(e=>e.decode());
      await page.getByRole('button',{name:'Следующее фото',exact:true}).click();
    }
    assert.equal(await page.locator('.carousel-counter').innerText(),'1 / 6');
    await page.getByRole('button',{name:'Предыдущее фото',exact:true}).click();
    assert.equal(await page.locator('.carousel-counter').innerText(),'6 / 6');
    for(const image of await page.locator('main img').all())await image.evaluate(e=>e.decode());
    assert(!veneerText.includes('полностью безопас'));assert(!veneerText.includes('на все ногти ног'));
    assert(new URL(await page.locator('[data-channel="telegram"]').getAttribute('href')).searchParams.get('text').includes('Установка виниров SMART на ногти'));
    await page.goto('http://127.0.0.1:8767/');

    for(const [href,title] of [['#about','Татьяна Бугримова'],['#portfolio','Портфолио'],['#','Педикюр и подология']]){
      await page.locator('.tabbar a[href="'+href+'"]').click();
      await page.waitForFunction(expected=>location.hash===expected,href==='#'?'':href);
      await page.waitForFunction(text=>document.querySelector('main').innerText.includes(text),title);
      assert.equal(await page.locator('.tabbar [aria-current="page"]').getAttribute('href'),href);
    }
    await page.locator('[data-service="thread"]').click();
    await page.waitForFunction(()=>document.querySelector('main h1')?.textContent==='Титановая нить');
    assert.equal(await page.locator('.tabbar [aria-current="page"]').getAttribute('href'),'#');
    await page.goBack();

    await page.goto('http://127.0.0.1:8767/#about');
    await page.locator('.about-photo').waitFor();
    await page.waitForFunction(()=>document.querySelector('.about-photo')?.naturalWidth>0);
    await page.goto('http://127.0.0.1:8767/#service/insoles');
    const insolesText=await page.locator('main').innerText();
    for(const text of ['плантоскопе','компьютере','прокат стопы','ламели','съёмные стельки','в день приёма'])assert(insolesText.includes(text),'Insole process: '+text);
    assert.equal(await page.locator('main img').count(),1);
    await page.locator('main img').evaluate(e=>e.decode());
    for(const [id,file] of [['thread','thread-example'],['fraser','fraser-example']]){
      await page.goto('http://127.0.0.1:8767/#service/'+id);
      assert.equal(await page.locator('main img').count(),1);
      assert.equal(await page.locator('main img').getAttribute('src'),'assets/photos/'+file+'.webp');
      await page.locator('main img').evaluate(e=>e.decode());
    }
    await page.goto('http://127.0.0.1:8767/#portfolio');
    assert.equal(await page.locator('.portfolio-grid figure').count(),18,'Selected local portfolio photographs');
    assert.equal(await page.locator('img[src*="red-finish.webp"],img[src*="decorative-finish.webp"]').count(),0,'Old covering photos removed');
    assert.equal(await page.locator('.portfolio-grid img').first().getAttribute('src'),'assets/photos/tatiana.webp','Portrait leads portfolio');
    assert.equal(await page.locator('.clinical-gallery').getAttribute('open'),null,'Close-up gallery starts collapsed');
    await page.locator('.clinical-gallery summary').click();
    for(const image of await page.locator('.portfolio-grid img').all()){
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(e=>e.decode());
      assert(await image.getAttribute('alt'));
    }
    await page.goto('http://127.0.0.1:8767/#training');
    await page.getByRole('link',{name:'← Назад к каталогу',exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-service]').length===10);
    await page.goto('http://127.0.0.1:8767/#training');
    assert.equal(await page.locator('[data-course]').count(),5,'Five confirmed courses');
    assert.equal(await page.locator('.tabbar [aria-current="page"]').getAttribute('href'),'#training');
    for(const [id,name,prices] of [
      ['smart','SMART 2.0',['15 000 ₽']],['izi','IZI',['10 000 ₽']],
      ['smart-izi','SMART 2.0 + IZI',['20 000 ₽']],
      ['smarticure','SMARTICURE',['42 000 ₽','32 000 ₽','22 000 ₽']],
      ['vinicure','Виникюр',['22 000 ₽','Фиксатор','Комплекты виниров для рук и ног']]]){
      await page.locator('[data-course="'+id+'"]').click();
      await page.waitForFunction(text=>document.querySelector('main h1')?.textContent===text,name);
      const text=await page.locator('main').innerText();for(const price of prices)assert(text.includes(price),'Course fact missing: '+price);
      const draft=new URL(await page.locator('[data-channel="telegram"]').getAttribute('href')).searchParams.get('text');
      assert(draft.includes(name)&&draft.includes('обучении')&&!draft.includes('на услугу'),'Course-specific draft');
      assert.equal(await page.locator('.tabbar [aria-current="page"]').getAttribute('href'),'#training');
      await page.locator('.back').click();await page.waitForFunction(()=>document.querySelectorAll('[data-course]').length===5);
    }
    await page.goto('http://127.0.0.1:8767/#course/missing');
    assert((await page.locator('main').innerText()).includes('Курс не найден'));
    await page.goto('http://127.0.0.1:8767/#contacts');
    for(const [title,url] of [['Instagram — @tatiana_bugrimova','https://www.instagram.com/tatiana_bugrimova'],['ВКонтакте — tatiana_bugrimova','https://vk.ru/tatiana_bugrimova']]){
      const a=page.getByRole('link',{name:title,exact:true});assert.equal(await a.getAttribute('href'),url);
      assert((await a.getAttribute('rel')).includes('noopener'));assert.equal(await a.getAttribute('target'),'_blank');
    }
    const checkContrast=async(subject=page)=>{
      const results=await subject.evaluate(()=>{
        const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
        const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
        return [...document.querySelectorAll('.card-description,.card-price,.lead,.help p,.button,.notice,.contact-line,.card-link,.tabbar a')].map(e=>{
          let p=e,bg;while(p){bg=getComputedStyle(p).backgroundColor;if(bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')break;p=p.parentElement;}
          const a=lum(rgb(getComputedStyle(e).color)),b=lum(rgb(bg));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        });
      });
      assert(results.every(r=>r>=4.5),'Body/button contrast must be at least 4.5');
    };
    for(const theme of ['light','dark']) {
      await page.emulateMedia({colorScheme:theme});
      for(const width of [320,360,375,390,414,430,768,1440]) {
        await page.setViewportSize({width,height:900});
        for(const hash of ['','#service/pedicure','#service/veneers','#service/thread','#service/ingrown','#service/warts','#service/insoles','#service/fraser','#service/sample','#contacts','#service/missing','#about','#portfolio','#training','#course/smart','#course/izi','#course/smart-izi','#course/smarticure','#course/vinicure','#course/missing']) {
          await page.goto('http://127.0.0.1:8767/'+hash);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width+theme+hash);
          for(const e of await page.locator('a:visible,button:visible').all()) {
            const b=await e.boundingBox();assert(b.width>=44&&b.height>=44,'Small touch target '+await e.innerText());
          }
          await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
          assert(await page.locator('footer').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('.tabbar').getBoundingClientRect().top),'Footer must clear fixed navigation');
          if(!hash)await checkContrast();
        }
      }
    }
    await page.goto('http://127.0.0.1:8767/#service/thread');
    assert((await page.locator('main').innerText()).includes('3 000 ₽ за один ноготь'));
    const telegram=new URL(await page.locator('[data-channel="telegram"]').first().getAttribute('href'));
    assert.equal(telegram.pathname,'/bugrimova_tan');assert(telegram.searchParams.get('text').includes('Титановая нить'));
    assert.equal(new URL(await page.locator('[data-channel="whatsapp"]').first().getAttribute('href')).pathname,'/79263133370');
    assert.equal(await page.locator('[data-channel="phone"]').first().getAttribute('href'),'tel:+79263133370');
    await page.goto('http://127.0.0.1:8767/#service/pedicure');assert((await page.locator('main').innerText()).includes('от 5 000 ₽'));
    await page.goto('http://127.0.0.1:8767/#service/ingrown');assert((await page.locator('main').innerText()).includes('от 2 500 ₽'));
    await page.goto('http://127.0.0.1:8767/#service/warts');assert((await page.locator('main').innerText()).includes('1 500 ₽ за одну мозоль или бородавку'));
    await page.goto('http://127.0.0.1:8767/#service/insoles');assert((await page.locator('main').innerText()).includes('12 000–14 000 ₽ за пару'));
    await page.goto('http://127.0.0.1:8767/#service/fraser');assert((await page.locator('main').innerText()).includes('6 000 ₽ за одну скобу'));assert((await page.locator('main').innerText()).includes('Крючковая коррекционная система'));
    await page.goto('http://127.0.0.1:8767/#service/sample');assert((await page.locator('main').innerText()).includes('300 ₽'));assert((await page.locator('main').innerText()).includes('самостоятельно относите в лабораторию'));
    assert((await page.locator('.brand').innerText()).includes('ПиП'));
    await page.goto('http://127.0.0.1:8767/');await page.locator('[data-service="thread"]').click();await page.goBack();assert.equal(await page.locator('[data-service]').count(),10);
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
    await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'light'});await page.screenshot({path:path.join(__dirname,'../output/mobile-light.png'),fullPage:true});await page.screenshot({path:path.join(__dirname,'../output/tabbar-mobile.png')});
    await page.emulateMedia({colorScheme:'dark'});await page.screenshot({path:path.join(__dirname,'../output/mobile-dark.png'),fullPage:true});
    await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'light'});await page.screenshot({path:path.join(__dirname,'../output/desktop.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:8767/#service/thread');await page.screenshot({path:path.join(__dirname,'../output/service-mobile.png'),fullPage:true});
    await page.goto('http://127.0.0.1:8767/#training');await page.screenshot({path:path.join(__dirname,'../output/training-mobile.png')});
    await page.goto('http://127.0.0.1:8767/#course/smarticure');await page.screenshot({path:path.join(__dirname,'../output/training-prices.png'),fullPage:true});
    // A fake SDK tests adaptation only. This does not authenticate or contact Telegram.
    const tg=await browser.newContext();await tg.route('https://telegram.org/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
    await tg.addInitScript(()=>{window.calls=[];window.events={};window.Telegram={WebApp:{initData:'unverified-test-data',colorScheme:'dark',themeParams:{bg_color:'#17212b',text_color:'#f5f5f5',secondary_bg_color:'#232e3c',hint_color:'#bac5d2',button_color:'#70b5ed',button_text_color:'#102436'},safeAreaInset:{top:24,bottom:16},contentSafeAreaInset:{top:40,bottom:8},ready(){},expand(){},onEvent(n,f){window.events[n]=f},BackButton:{show(){},hide(){},onClick(f){window.back=f}},openLink(u){window.calls.push(u)},openTelegramLink(u){window.calls.push(u)}}};});
    const t=await tg.newPage();await t.goto('http://127.0.0.1:8767/#service/thread');assert.equal(await t.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()),'#70b5ed','Use Telegram button colour');await t.locator('[data-channel="telegram"]').click();await t.locator('[data-channel="whatsapp"]').click();assert.equal(await t.evaluate(()=>calls.length),2);
    assert.equal(await t.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--safe-top').trim()),'64px');
    assert(await t.locator('.tabbar').evaluate(e=>parseFloat(getComputedStyle(e).paddingBottom)>=24),'Telegram bottom inset');
    await t.evaluate(()=>{Telegram.WebApp.colorScheme='light';events.themeChanged();});assert.equal(await t.locator('html').getAttribute('data-theme'),'light');
    await t.evaluate(()=>{Telegram.WebApp.themeParams={bg_color:'#ffffff',text_color:'#111111',secondary_bg_color:'#f6f6f6',hint_color:'#999999',button_color:'#eeffee',button_text_color:'#ffffff'};events.themeChanged();});await checkContrast(t);
    await t.evaluate(()=>back());assert.equal(await t.locator('[data-service]').count(),10);
    await t.goto('http://127.0.0.1:8767/#contacts');
    await t.getByRole('link',{name:'Instagram — @tatiana_bugrimova',exact:true}).click();
    await t.getByRole('link',{name:'ВКонтакте — tatiana_bugrimova',exact:true}).click();
    assert.equal(await t.evaluate(()=>calls.length),4);assert.deepEqual(await t.evaluate(()=>calls.slice(-2)),['https://www.instagram.com/tatiana_bugrimova','https://vk.ru/tatiana_bugrimova']);
    const broken=await browser.newContext();await broken.route('https://telegram.org/**',r=>r.abort());await broken.route('**/data.js*',r=>r.abort());const b=await broken.newPage();await b.goto('http://127.0.0.1:8767/');assert((await b.locator('main').innerText()).includes('Не удалось загрузить услуги'));assert(await b.locator('a[href="tel:+79263133370"]').count());assert.equal(await b.getByRole('button',{name:'Повторить'}).count(),1,'Data failure must offer retry');
    const nojs=await browser.newContext({javaScriptEnabled:false});const n=await nojs.newPage();await n.goto('http://127.0.0.1:8767/');assert(await n.locator('noscript').isVisible());assert(await n.locator('noscript a[href="https://t.me/bugrimova_tan"]').isVisible());
    console.log('PASS: 8 widths × 2 themes × 20 screens; prices, contacts, history, 44px targets, SDK adaptation, safe areas, missing data; no live messages sent.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
