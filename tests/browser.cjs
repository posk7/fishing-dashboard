const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PW||'playwright-core');
const data=require('./fixture.cjs');
(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'UTC',locale:'ru-RU',serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html')}):r.abort());
 await page.goto('http://localhost:9123/');
 page.setDefaultTimeout(4000);
 await page.waitForSelector('#fab');
 const run=fn=>page.evaluate(fn);
 const stats=()=>page.click('[data-tab="stats"]');
 await stats();
 await page.waitForSelector('#stats-box .empty');
 await page.evaluate(async data=>{let a=window.FD_APP;for(let s of ['trips','catches'])for(let x of data[s])await a.dbPut(s,x);await a.reloadAllData();a.renderAll()},data);
 await page.click('#stats-seg [data-period="range"]');
 await run(()=>{for(let [id,v] of [['stats-from','2024-01-01'],['stats-to','2024-01-31']]){let el=document.getElementById(id);el.value=v;el.onchange()}});
 const read=()=>page.locator('#stats-box').innerText();
 console.log((await read()).slice(0,570),errors);
 if(process.env.BASELINE)return;
 // assertions
 const tiles=()=>page.locator('#stats-box .tile-v').allTextContents();
 const january=['4','4','1.0','6.00','3/4','2.00','3.50','3/4','0.86'];
 assert.deepEqual(await tiles(),january);
 await page.click('#stat-summary');
 await page.selectOption('#stat-pressure','down');
 assert.deepEqual(await tiles(),['1','0','0.0','—','—','—','1.00','1/1','0.00']);
 await page.selectOption('#stat-place','name:Река');
 await page.waitForSelector('#stats-box .empty');
 await page.click('#stat-clear'); await page.click('#stat-summary');
 assert.equal(await page.locator('#stats-seg .active').getAttribute('data-period'),'range');
 await page.waitForTimeout(380);
 if(process.env.SCREEN)await page.screenshot({path:process.env.SCREEN});
 assert.match(await read(),/75%/);assert.match(await read(),/2023-12-01 – 2023-12-31/);
 assert.equal(await page.locator('.heat-nav span').textContent(),'2024');
 assert.equal(await page.locator('.heat-scroll g[data-nav]').count(),4);
 assert.match(await page.locator('#stats-box .chart-svg').first().textContent(),/^4/);
 await page.click('#stat-summary');
 for(const [key,val,n,f] of [['place','name:Озеро',2,2],['species','Щука',4,3],['pressure','flat',1,1],['platform','С берега',2,1],['lure','Воблер',4,4]]){
   await page.selectOption('#stat-'+key,val);assert.deepEqual((await tiles()).slice(0,2),[String(n),String(f)]);
   await page.click('#stat-clear');
 }
 await page.click('#stat-summary');
 const rows=()=>page.locator('#list-box .swipe').count();
 await page.locator('.bar-row').filter({hasText:'Воблер · A'}).first().click();
 assert.equal(await rows(),3);await stats();
 await page.locator('.bar-row').filter({hasText:'Озеро'}).first().click();
 assert.equal(await rows(),2);await stats();
 await page.locator('.ring-row').last().click();assert.equal(await rows(),1);await stats();
 await page.locator('.chart-svg').first().locator('g[data-nav]').first().click();assert.equal(await rows(),4);await stats();
 for(let width of [320,390,768,1280]){
   await page.setViewportSize({width,height:844});
   assert(await run(()=>{const e=document.getElementById('tab-stats');return e.scrollWidth<=e.clientWidth+1}));
 }
 await page.setViewportSize({width:390,height:844});
 await page.click('#record-card');await page.click('#d-add');await page.fill('#c-weight','0x10');
 await page.click('#catch-save-btn');await page.waitForSelector('#c-weight.invalid');
 await page.fill('#c-weight','1,5');
 await run(()=>{const b=document.getElementById('catch-save-btn');b.click();b.click()});
 await page.waitForSelector('#catch-modal',{state:'hidden'});
 assert.equal(await run(()=>FD_APP.state.catches.length),7);
 await page.locator('#d-catches .crow').filter({hasText:'1.50'}).first().click();
 await page.fill('#c-weight','2,5');await page.click('#catch-save-btn');
 await page.waitForSelector('#catch-modal',{state:'hidden'});
 await run(()=>FD_APP.closeTripDetail(true));await stats();assert.equal((await tiles())[3],'8.50');
 await page.click('#record-card');await page.click('#d-del');await page.click('#as-buttons button');
 await page.waitForFunction(()=>!FD_APP.findTrip('d'));await stats();
 assert.deepEqual((await tiles()).slice(0,4),['3','3','1.0','3.00']);
 await page.reload();await page.waitForFunction(()=>FD_APP.state.trips.length===5);
 assert.equal(await run(()=>FD_APP.state.catches.length),5);
 await stats();assert.deepEqual((await tiles()).slice(0,4),['4','4','1.0','4.00']);
 // backup
 // Native export, reimport twice, then reject a conflicting file before writing.
 await page.click('[data-tab="settings"]');
 const download=page.waitForEvent('download');
 await page.click('#btn-export-json');
 const path=await (await download).path();
 const raw=fs.readFileSync(path,'utf8');
 const backup=JSON.parse(raw);
 assert.equal(backup.catches.length,5);
 for(let i=0;i<2;i++){
   await page.setInputFiles('#import-json-input',{name:'control.json',mimeType:'application/json',buffer:Buffer.from(raw)});
   await page.click('#as-buttons button');
   await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('Импорт завершён'));
   await page.waitForSelector('#action-sheet-modal',{state:'hidden'});
 }
 assert.equal(await run(()=>FD_APP.state.catches.length),5);
 const invalid=JSON.stringify({trips:[data.trips[0],data.trips[0]]});
 await page.setInputFiles('#import-json-input',{name:'duplicate.json',mimeType:'application/json',buffer:Buffer.from(invalid)});
 await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('повторяющиеся'));
 assert.equal(await run(()=>FD_APP.state.trips.length),5);
 assert.equal(await run(async()=>{let a=FD_APP;await a.patchStored('trips','d',row=>true);await a.reloadAllData();return !!a.findTrip('d')}),false);
 console.log('PASS export, two imports, duplicate rejection and delayed update');
 await page.click('[data-tab="trips"]');
 await run(()=>FD_APP.openTripDetail('a'));
 await page.click('#d-del');await page.click('#as-buttons button');
 await page.waitForFunction(()=>!FD_APP.findTrip('a'));
 await page.click('#toast .toast-btn');
 await page.waitForFunction(()=>FD_APP.findTrip('a') && FD_APP.state.catches.length===5);
 await stats();assert.deepEqual((await tiles()).slice(0,4),['4','4','1.0','4.00']);
 console.log('PASS undo');
 assert.deepEqual(errors,[]);
 console.log('PASS browser: stats, filters, charts, widths, add, invalid input, double save, edit, cascade delete, reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
