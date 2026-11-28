const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = process.argv[2];
const types = {'.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.css':'text/css','.js':'text/javascript','.json':'application/json','.pdf':'application/pdf'};
const server = http.createServer((req,res) => {
 let file = path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)) return res.writeHead(403).end();
 if(fs.existsSync(file) && fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
 if(!fs.existsSync(file)) return res.writeHead(404).end();
 res.setHeader('Content-Type',types[path.extname(file)]||'text/html');
 res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  for(const width of [1280,768,390]) for(const theme of ['light','dark']) {
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',response=>{if(response.url().startsWith('http://127.0.0.1')&&response.status()>=400)errors.push(response.status()+' '+response.url());});
   await page.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
   await page.goto('http://127.0.0.1:'+server.address().port+'/projects/community-radio/');
   await page.locator('.case-study-tags').waitFor();
   assert.equal(await page.locator('.cr-facts').count(),0,'Removed metrics strip must stay absent');
   assert.equal(await page.locator('#system img').count(),13,'Design-system visual evidence is incomplete');
   assert.equal(await page.locator('.cr-next-steps li').count(),3);
   assert.ok(await page.locator('img[src$="type-variables-source.png"]').evaluate(image=>Number(image.getAttribute('width'))>2000));
   await page.locator('details').evaluateAll(elements=>elements.forEach(element=>element.open=true));
   for(const image of await page.locator('article img').all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(image=>image.decode());
    assert.ok(await image.evaluate(image=>image.naturalWidth>0));
   }
   await page.locator('details').evaluateAll(elements=>elements.forEach(element=>element.open=false));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow at '+width);
   assert.deepEqual(errors,[]);
   if(output) {
    fs.mkdirSync(output,{recursive:true});
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:path.join(output,width+'-'+theme+'-top.png')});
    for(const section of ['system','shopping','responsive','checkout']) {
     await page.locator('#'+section).scrollIntoViewIfNeeded();
     await page.screenshot({path:path.join(output,width+'-'+theme+'-'+section+'.png')});
    }
    for(const name of ['type-variables','buttons-detail','product-cards']) {
     const file = name === 'type-variables' ? 'type-variables-source.png' : name+'.webp';
     await page.locator('img[src$="/'+file+'"]').scrollIntoViewIfNeeded();
     await page.screenshot({path:path.join(output,width+'-'+theme+'-'+name+'.png')});
    }
    await page.locator('.cr-next-steps').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,width+'-'+theme+'-next-steps.png')});
   }
   await page.locator('#shopping img').first().click();
   await page.locator('.image-lightbox').waitFor({state:'visible'});
   await page.keyboard.press('Escape');
   await page.locator('.image-lightbox').waitFor({state:'hidden'});
   await page.close();
  }
  console.log('PASS: 3 viewport widths × 2 themes; all project images load; no overflow or page errors; image zoom works');
 } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
