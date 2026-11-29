const {chromium, webkit, devices} = require('/tmp/revenant-browser-qa/node_modules/playwright');
const assert = require('node:assert/strict');

async function samples(locator, read, count, ms) {
  const values = [];
  for (let i = 0; i < count; i++) {
    values.push(await locator.evaluate(read));
    await locator.page().waitForTimeout(ms);
  }
  return values;
}

(async () => {
  const engine = process.argv[2];
  const browser = await ({chromium, webkit})[engine].launch();
  try {
    for (const reducedMotion of ['no-preference','reduce']) {
      const device = engine === 'webkit' ? 'iPhone 13' : 'Pixel 7';
      const context = await browser.newContext({...devices[device], reducedMotion});
      const page = await context.newPage();
      await page.goto('https://revenantai.net/?hero-check=10.1', {waitUntil:'domcontentloaded'});
      await page.locator('.hero-photo').waitFor();
      const hero = page.locator('.hero-art');
      await page.locator('#contact').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(180);
      await hero.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(100);
      const heroFrames = await samples(page.locator('.hero-photo'),el=>getComputedStyle(el).transform,6,125);
      const stage = page.locator('.stage').nth(1);
      const clip = stage.locator('.stage-clip');
      await stage.locator('summary').tap();
      const heights = await samples(clip,el=>Math.round(el.getBoundingClientRect().height),7,125);
      await stage.locator('summary').tap();
      await page.waitForTimeout(650);
      const closed = await stage.evaluate(el=>!el.open);
      const info = {engine,device,reducedMotion,heroFrames,heights,closed};
      console.log(JSON.stringify(info));
      assert.equal(closed,true);
      assert(heights.at(-1)>0);
      if (reducedMotion === 'reduce') {
        assert.equal(new Set(heroFrames).size,1);
        assert.equal(new Set(heights).size,1);
      } else {
        assert(new Set(heroFrames).size>=2, 'Expected hero to move');
        assert(new Set(heights).size>=2, 'Expected stage to animate');
      }
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
