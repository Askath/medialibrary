import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
const root = fileURLToPath(new URL('../..',import.meta.url));
const port = 8081;
const api = spawn(process.execPath,['backend/scripts/e2e-server.js'],{cwd:root,stdio:'inherit'});
const web = spawn(process.execPath,['blood/web/server.mjs'],{cwd:root,stdio:'inherit',env:{...process.env,PORT:String(port),API_URL:'http://127.0.0.1:3000'}});
const base = 'http://127.0.0.1:' + port;
async function request(path,body,method='POST') {
  const response = await fetch(base+path,body === undefined ? undefined : {method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal(response.ok,true,await response.clone().text());
  return response.status === 204 ? undefined : response.headers.get('content-type').includes('json') ? response.json() : response.text();
}
try {
  for (let i=0;;i++) {
    try { if ((await fetch('http://127.0.0.1:3000/api/health')).ok && (await fetch(base+'/')).ok) break; } catch {}
    if(i===60) throw new Error('test servers did not start'); await sleep(500);
  }
  const book=await request('/api/media',{kind:'book',title:'Smoke <Book>',series:'Saga',seriesNumber:1,seriesTotal:3,owned:true,pages:400,pagesRead:150});
  const game=await request('/api/media',{kind:'game',title:'Smoke Game',gameLengthHours:20,hoursPlayed:5,wishlist:true});
  await request('/api/media',{kind:'film',title:'Smoke Film',status:'completed'});
  let html=await request('/');
  assert.match(html,/Smoke &lt;Book&gt;/); assert.match(html,/37\.5%/); assert.match(html,/25\.0%/);
  assert.match(await request('/?view=series'),/Missing: 2, 3/);
  assert.match(await request('/?view=wishlist'),/Smoke Game/);
  assert.doesNotMatch(await request('/?view=open'),/Smoke Film/);
  assert.match(await request('/?view=book&query=SMOKE'),/Smoke &lt;Book&gt;/);
  assert.match(await request('/?edit='+book.id),/value="400"/);
  assert.match(await request('/?view=import'),/Import valid rows/);
  assert.match(await request('/static/raven.css'),/--raven-primary/);
  assert.match(await request('/static/styles/library.css'),/media-grid/);
  assert.match(await request('/static/styles/editor.css'),/progress-fields/);
  assert.match(await request('/static/client.js'),/import-confirm/);
  await request('/api/media/'+game.id,{kind:'game',title:'Updated game'},'PUT');
  assert.match(await request('/?view=game'),/Updated game/);
  const deleted=await fetch(base+'/api/media/'+game.id,{method:'DELETE'}); assert.equal(deleted.status,204);
  const imported=await request('/api/media/import',{items:[{kind:'film',title:'Imported film'},{kind:'book',title:'Smoke <Book>'}]});
  assert.equal(imported.imported,1); assert.equal(imported.skipped,1);
  console.log('Blood HTTP smoke test passed');
  if (process.env.BROWSER_TEST === '1') {
    const {chromium} = await import('../../frontend/node_modules/playwright/index.mjs');
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
    try {
      const page = await browser.newPage();
      await page.goto(base+'/?view=book');
      assert.equal(await page.locator('.media-grid').evaluate(el => getComputedStyle(el).display),'grid');
      assert.equal(await page.locator('.workspace-body').evaluate(el => getComputedStyle(el).display),'grid');
      await page.getByRole('button',{name:'+ Add media'}).click();
      await page.locator('#editor input[name=title]').fill('Browser Book');
      await page.locator('#editor input[name=pages]').fill('200');
      await page.locator('#editor input[name=pagesRead]').fill('50');
      await page.locator('#editor button[type=submit]').click();
      await page.getByRole('heading',{name:'Browser Book'}).waitFor();
      assert.match(await page.locator('article').filter({hasText:'Browser Book'}).innerText(),/50 \/ 200 pages/);
      await page.locator('#theme').selectOption('dark');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      await page.getByRole('link',{name:'Import CSV'}).click();
      await page.locator('#csv-text').fill('title,kind,status\nBrowser Imported,game,planned');
      await page.getByRole('button',{name:'Preview'}).click();
      await page.getByRole('cell',{name:'Ready'}).waitFor();
      await page.getByRole('button',{name:'Import valid rows'}).click();
      await page.getByText('Imported 1; skipped 0.').waitFor();
      await page.getByRole('link',{name:'Games'}).click();
      await page.getByRole('heading',{name:'Browser Imported'}).waitFor();
      if(process.env.SCREENSHOT_PATH) await page.screenshot({path:process.env.SCREENSHOT_PATH,fullPage:true});
      console.log('Blood browser smoke test passed');
    } finally { await browser.close(); }
  }
} finally { web.kill(); api.kill(); }
