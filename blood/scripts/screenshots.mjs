import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from '../../frontend/node_modules/playwright/index.mjs';
const root = fileURLToPath(new URL('../..',import.meta.url));
const dir = process.env.SCREENSHOT_DIR || join(root,'blood','build','screenshots');
await mkdir(dir,{recursive:true});
const api = spawn(process.execPath,['backend/scripts/e2e-server.js'],{cwd:root,stdio:'inherit'});
const web = spawn(process.execPath,['blood/web/server.mjs'],{cwd:root,stdio:'inherit',env:{...process.env,PORT:'8081',API_URL:'http://127.0.0.1:3000'}});
const base='http://127.0.0.1:8081';
try {
  for(let i=0;;i++){try{if((await fetch(base+'/')).ok)break;}catch{}if(i===60)throw Error('server failed');await sleep(500);}
  const samples=[
    {kind:'book',title:'The Way of Kings',creator:'Brandon Sanderson',year:2010,series:'The Stormlight Archive',seriesNumber:1,seriesTotal:5,status:'in_progress',owned:true,pages:1007,pagesRead:430,genre:'Fantasy',rating:5},
    {kind:'book',title:'Words of Radiance',creator:'Brandon Sanderson',year:2014,series:'The Stormlight Archive',seriesNumber:2,seriesTotal:5,status:'planned',wishlist:true,pages:1087,genre:'Fantasy'},
    {kind:'game',title:'Hades II',creator:'Supergiant Games',year:2025,status:'in_progress',owned:true,hoursPlayed:24,gameLengthHours:50,format:'Steam',genre:'Roguelike'},
    {kind:'film',title:'Arrival',creator:'Denis Villeneuve',year:2016,status:'completed',owned:true,genre:'Science fiction',rating:5},
    {kind:'game',title:'Hollow Knight',creator:'Team Cherry',year:2017,status:'completed',owned:true,hoursPlayed:48,gameLengthHours:27,format:'Steam',rating:5},
    {kind:'film',title:'Perfect Days',creator:'Wim Wenders',year:2023,status:'planned',wishlist:true,genre:'Drama'}
  ];
  for (const sample of samples) {const r=await fetch(base+'/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sample)});if(!r.ok)throw Error(await r.text());}
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
    await page.goto(base);
    await page.locator('#theme').selectOption('light');
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:join(dir,'Blood-MediaLibrary-Light.png'),fullPage:true});
    await page.locator('#theme').selectOption('dark');
    await page.screenshot({path:join(dir,'Blood-MediaLibrary-Dark.png'),fullPage:true});
    await page.getByRole('link',{name:'Books'}).click();
    await page.getByRole('button',{name:'+ Add media'}).click();
    await page.locator('#editor input[name=title]').fill('The Name of the Wind');
    await page.locator('#editor input[name=pages]').fill('662');
    await page.locator('#editor input[name=pagesRead]').fill('180');
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:join(dir,'Blood-MediaLibrary-Editor.png'),fullPage:true});
    await page.getByRole('link',{name:'Import CSV'}).click();
    await page.locator('#csv-text').fill('title,kind,status,hoursPlayed\nCeleste,game,completed,12\nArrival,film,completed,\nThe Hobbit,book,planned,');
    await page.getByRole('button',{name:'Preview'}).click();
    await page.getByRole('cell',{name:'Ready'}).first().waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({path:join(dir,'Blood-MediaLibrary-CSV.png'),fullPage:true});
  } finally {await browser.close();}
} finally {web.kill();api.kill();}
