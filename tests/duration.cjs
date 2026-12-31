const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(4000);
  const errors=[];p.on('pageerror',e=>errors.push(e));
  await p.goto(pathToFileURL(resolve('index.html')).href);
  const days=p.locator('#newDays'),read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rixu.demo.v1')));
  const today=(await read()).tasks[1].start;
  const blocker={id:'block',lane:'r1',start:today+2,title:'交付',color:'#169b82',days:[{text:'交付',done:false}]};
  const setup=async data=>{
   await p.evaluate(v=>localStorage.setItem('rixu.demo.v1',JSON.stringify(v)),data);
   await p.reload();
  };
  const rect=s=>p.locator(s).first().boundingBox();
  const drag=async(x,y)=>{
   const a=await rect('#add');
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
   await p.mouse.move(x,y,{steps:10});
   return p.locator('#ghost').innerText();
  };
  const drop=async()=>{await p.mouse.up();await p.waitForTimeout(170)};
  await setup({tasks:[blocker]});
  assert.equal(await days.inputValue(),'1');
  await days.selectOption('3');await p.reload();assert.equal(await days.inputValue(),'3');
  assert.equal((await read()).tasks.length,1);
  const r=await rect('.date.today'),row=await rect('.row .rail'),x=r.x+r.width/2,y=row.y+row.height/2;
  assert.match(await drag(x,y),/日期重叠/);
  await drop();assert.equal((await read()).tasks.length,1);
  await p.click('#add');await p.keyboard.press('Enter');
  let board=await read(),t=board.tasks.find(t=>t.id!=='block');
  assert.equal(t.days.length,3);assert.equal(t.start,today);assert.notEqual(t.lane,board.tasks[0].lane);
  await p.click('#undo');assert.equal((await read()).tasks.length,1);
  assert.match(await drag(x-r.width,y),/新任务.*–/);await drop();await p.keyboard.press('Enter');
  board=await read();assert.equal(board.tasks[0].lane,board.tasks[1].lane);
  assert.equal(board.tasks[0].days.length,3);assert.equal(board.tasks[0].start,today-1);
  await days.selectOption('7');
  assert.match(await drag(x,r.y+r.height+2),/另起一行.*–/);await drop();await p.keyboard.press('Enter');
  t=(await read()).tasks[0];assert.equal(t.start,today);assert.equal(t.days.length,7);
  const card=p.locator('[data-task="'+t.id+'"]');
  assert.equal(await card.locator('.one').count(),0);
  await card.locator('textarea').nth(1).fill('收集反馈');
  assert.equal(await card.locator('.counter').innerText(),'0 / 1');
  const blank=await rect('.row[data-r="2"] .rail');
  await p.mouse.dblclick(x,blank.y+blank.height/2);await p.keyboard.press('Enter');
  assert.equal((await read()).tasks.at(-1).days.length,1);
  await p.reload();assert.equal(await days.inputValue(),'7');
  await setup({tasks:[blocker],newDays:99});
  assert.equal(await days.inputValue(),'1');
  for(const width of [1440,1131,961,768,651,390,375,320]){
   await p.setViewportSize({width,height:750});
   const a=await rect('#add'),d=await rect('#newDays'),h=await rect('header'),title=await rect('h1');
   assert(d.x>=a.x+a.width-1&&d.x+d.width<=h.x+h.width&&title.x+title.width<=a.x,'header at '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('Duration: persistence, legacy data, conflicts, click, drag, insertion, progress, double-click and header OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
