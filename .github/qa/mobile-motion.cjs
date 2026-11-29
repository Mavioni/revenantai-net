const { chromium, webkit, devices } = require('/tmp/revenant-browser-qa/node_modules/playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve('.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.jpg':'image/jpeg', '.svg':'image/svg+xml'};
  try {
    if (!file.startsWith(process.cwd() + path.sep)) throw Error('outside site');
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});

async function snapshot(art) {
  return art.evaluate(node => ({
    at: scrollY,hidden:document.hidden,prefers:matchMedia('(prefers-reduced-motion: reduce)').matches,ready:node.querySelector('[data-replay]')?.hidden,rootClass:document.documentElement.className,cls:node.className,animationNames:[...node.querySelectorAll('.motion-layer')].map(el=>getComputedStyle(el).animationName),top:Math.round(node.getBoundingClientRect().top),height:Math.round(node.getBoundingClientRect().height),vh:innerHeight,
    transforms: Array.from(node.querySelectorAll('.motion-layer'), el => getComputedStyle(el).transform),
    animations: node.getAnimations({subtree:true}).filter(a=>a.playState==='running').length
  }));
}

async function park(art) {
  await art.evaluate(node => node.scrollIntoView({behavior:'instant', block:'center'}));
  await art.page().waitForTimeout(100);
}

async function expectMotion(art, label) {
  const observed = [];
  for (let i=0; i<7; i++) {
    observed.push(await snapshot(art));
    await art.page().waitForTimeout(125);
  }
  assert(observed.every(item=>item.transforms.length>0), label + ': no motion layer');
  assert(new Set(observed.map(item=>item.at)).size===1, label + ': scroll did not settle');
  assert(new Set(observed.map(item=>JSON.stringify(item.transforms))).size>=2, label + ': transform did not change at rest: '+JSON.stringify(observed));
  console.log(label, JSON.stringify(observed.map(item=>[item.at,item.transforms])));
}

async function checkDevice(engine, deviceName) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({...devices[deviceName],reducedMotion:'no-preference'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',err=>{console.error('PAGE_ERROR',err.message,err.stack);errors.push(err.message)});
    const url = 'http://127.0.0.1:' + server.address().port;
    page.on('console',message=>{if(message.type()==='error')console.error('PAGE_CONSOLE',message.text())});
    await page.goto(url);
    const arts=page.locator('.specimen');
    assert.equal(await arts.count(),3);
    for (const [index, art] of (await arts.all()).entries()) {
      await park(art);
      await expectMotion(art,deviceName+' entry '+index);
    }
    const art=arts.first();
    await park(art);
    await expectMotion(art,deviceName+' re-entry');
    await page.waitForTimeout(2500);
    await art.locator('[data-replay]').click();
    await expectMotion(art,deviceName+' replay');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'horizontal overflow');
    await context.close();
    const reduced=await browser.newContext({...devices[deviceName],reducedMotion:'reduce'});
    const still=await reduced.newPage();
    still.on('pageerror',err=>{console.error('PAGE_ERROR',err.message,err.stack);errors.push(err.message)});
    await still.goto(url);
    const reducedArt=still.locator('.specimen').first();
    await park(reducedArt);
    const first=await snapshot(reducedArt);
    await still.waitForTimeout(350);
    const second=await snapshot(reducedArt);
    assert.equal(first.animations+second.animations,0, 'unexpected automatic reduced motion');
    assert.deepEqual(first.transforms,second.transforms);
    await reducedArt.locator('[data-replay]').click();
    await expectMotion(reducedArt,deviceName+' reduced manual replay');
    assert.deepEqual(errors,[]);
    await reduced.close();
  } finally { await browser.close(); }
}

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {
    if (process.argv[2]==='webkit') await checkDevice(webkit,'iPhone 13');
    else await checkDevice(chromium,'Pixel 7');
  } finally { server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
