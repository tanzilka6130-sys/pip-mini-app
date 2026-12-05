const assert=require('node:assert/strict');
const {chromium}=require('/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try{
    const base=process.env.APP_URL||'http://127.0.0.1:8767/';
    for(const mode of ['unavailable','delayed']){
      const context=await browser.newContext({viewport:{width:390,height:844}});
      let release;const gate=new Promise(resolve=>release=resolve);
      await context.route('https://telegram.org/**',async r=>{
        if(mode==='delayed')await gate;
        await r.fulfill({contentType:'application/javascript',body:mode==='delayed'?`window.Telegram={WebApp:{initData:'artificial-test-only',colorScheme:'light',themeParams:{},BackButton:{show(){window.testBackVisible=true},hide(){window.testBackVisible=false},onClick(){}},ready(){window.testReady=true},expand(){},onEvent(){}}};`:''});
      });
      const page=await context.newPage();
      const fragment='tgWebAppData=artificial-test-only&tgWebAppVersion=8.0&tgWebAppPlatform=ios&tgWebAppThemeParams=%7B%7D';
      await page.goto(base+'#'+fragment,{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('main h1').innerText(),'Педикюр и подология','Telegram launch parameters must open catalogue ('+mode+')');
      assert.equal(await page.locator('[data-service]').count(),10);
      assert.equal(await page.evaluate(()=>location.hash),'#'+fragment,'Keep parameters for delayed SDK');
      if(mode==='delayed'){
        release();await page.waitForFunction(()=>window.testReady);
        assert.equal(await page.evaluate(()=>window.testBackVisible),false);
      }
      await page.locator('[data-service="thread"]').click();
      assert.equal(await page.locator('main h1').innerText(),'Титановая нить');
      await page.getByRole('link',{name:'← Назад к услугам',exact:true}).click();
      assert.equal(await page.locator('[data-service]').count(),10);
      await page.goto(base+'#service/missing');
      assert.equal(await page.locator('main h1').innerText(),'Услуга не найдена','Keep genuine unknown-service handling');
      await context.close();
    }
    console.log('PASS Telegram launch parameters, delayed/unavailable SDK, catalogue, navigation and missing service');
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exit(1)});
