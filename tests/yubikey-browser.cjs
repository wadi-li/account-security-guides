// Запуск с установленным playwright-core и Chrome через CHROME_PATH.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  try {
    for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
      const page=await browser.newPage({viewport});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
      assert.equal(await page.locator('#key-models tr').count(),9);
      assert.equal(await page.locator('#key-services tr').count(),22);
      await page.locator('#key-service-search').fill('GitHub');
      assert.equal(await page.locator('#key-services tr').count(),1);
      await page.locator('#key-service-search').fill('');
      await page.locator('#key-model-search').fill('5C NFC');
      assert.equal(await page.locator('#key-models tr').count(),1);
      await page.locator('[name=transport]').selectOption('NFC');
      await page.locator('[name=model]').selectOption('YubiKey 5 Nano');
      await page.locator('#key-diagnostic button').click();
      assert.match(await page.locator('#key-result').innerText(),/не имеет NFC/);
      await page.locator('#key-browser-check').click();
      await page.waitForFunction(()=>document.getElementById('key-browser-result').textContent.includes('WebAuthn')); 
      assert.match(await page.locator('#key-browser-result').innerText(),/WebAuthn/);
      await page.locator('#themeBtn').click();
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('OK',viewport.width);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});



