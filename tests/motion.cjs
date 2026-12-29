const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const mouse=page.mouse, wait=ms=>page.waitForTimeout(ms);
  const get=async sel=>page.locator(sel).first().boundingBox();
  const row=i=>'.row[data-r="'+i+'"]';
  const source=row(1)+' .bar:last-child';
  const move=async(sel,x,y)=>{
   const b=await get(sel+' .headline');
   await mouse.move(b.x+72,b.y+16);await mouse.down();
   await mouse.move(x,y,{steps:8});await wait(150);
  };
  const anim=()=>page.evaluate(()=>document.getAnimations().filter(a=>a.effect.target.matches('.bar')&&a.effect.getKeyframes().some(f=>f.transform)).length);
  const insert=()=>page.locator('#ghost.inserting').isVisible();
  const first=await get(row(0)), second=await get(row(1)), x=(await get(source)).x+72;
  // The date header and the first row share the same insertion strip.
  await move(source,x,first.y-16);assert(await insert());
  assert.equal((await get('#line')).height,40);
  await mouse.move(x,first.y+18);assert(await insert());
  await mouse.move(x,first.y-12);await mouse.up();
  assert((await anim())>=2,'Moved card and displaced cards should animate');
  await wait(280);assert.equal(await anim(),0);
  assert.equal(await page.locator(row(0)+' .title').innerText(),'新品发布准备');
  await page.keyboard.press('Control+z');await wait(150);
  // Hysteresis prevents toggling between targets near the edge.
  await move(source,x,second.y-18);assert(await insert());
  await mouse.move(x,second.y+23);assert(await insert());
  await mouse.move(x,second.y+27);assert(!await insert());
  await mouse.move(x,second.y+18);assert(await insert());
  await mouse.up();await wait(300);
  assert.equal(await page.locator(row(1)+' .title').innerText(),'新品发布准备');
  await page.keyboard.press('Control+z');await wait(150);
  // Grabbing near the top of a bar and moving horizontally must keep its lane.
  const b=await get(source), w=(await get('.date.today')).width;
  await mouse.move(b.x+72,b.y+5);await mouse.down();await mouse.move(b.x+72+w,b.y+6,{steps:12});
  await wait(150);assert(!await insert());await mouse.up();await wait(260);
  assert.equal(await page.locator(row(1)+' .bar').count(),2);
  const after=await get(source);assert(Math.abs(after.x-b.x-w)<2);
  await page.emulateMedia({reducedMotion:'reduce'});
  await move(source,x,first.y+17);assert(await insert());await mouse.up();assert.equal(await anim(),0);
  assert.equal(errors.length,0);
  console.log('Top edge, 40px insertion zone, hysteresis, horizontal drag, settling motion and reduced motion OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});