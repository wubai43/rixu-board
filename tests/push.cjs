const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const wait=ms=>page.waitForTimeout(ms),mouse=page.mouse;
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rixu.demo.v1')));
  const today=(await state()).tasks[1].start;
  const card=(id,title,lane,offset,length=1,color='#169b82')=>({
   id,title,lane,start:today+offset,color,days:Array.from({length},(_,i)=>({text:title+' · '+(i+1),done:i===1}))
  });
  const setup=async(tasks,show=true)=>{
   await page.evaluate(s=>localStorage.setItem('rixu.demo.v1',JSON.stringify(s)),{tasks,widths:{},show});
   await page.reload();await wait(100);
  };
  const layout=async()=>{
   const lanes=new Map();
   for(const t of (await state()).tasks){
    if(!lanes.has(t.lane))lanes.set(t.lane,[]);
    const items=lanes.get(t.lane);
    for(const u of items)assert(u.start+u.days.length<=t.start||t.start+t.days.length<=u.start,'overlap');
    items.push(t);
   }
   return [...lanes.values()].map(items=>items.map(t=>t.id).join(''));
  };
  const bar=id=>page.locator('[data-task="'+id+'"]');
  const hover=async(from,to)=>{
   const s=await bar(from).boundingBox(),d=await bar(to).boundingBox();
   await mouse.move(s.x+54,s.y+17);await mouse.down();
   await mouse.move(d.x+54,d.y+d.height/2,{steps:10});await wait(165);
  };
  const count=async n=>{
   assert.equal(await page.locator('#ghost.pushing small').innerText(),'↓ 向下挤 '+n+' 项');
   assert.equal(await page.locator('.push-target').count(),n);
  };
  const drop=async()=>{await mouse.up();await wait(270)};
  const base=[
   card('a','整理素材','1',0),card('b','确认文案','1',1,1,'#417dda'),
   card('c','设计评审','2',0,1,'#da852c'),card('d','移动端适配','2',2,2,'#d15f8c'),
   card('e','交付设计稿','3',0,1,'#8061d5'),card('f','收集反馈','3',1)
  ];
  await setup(base);
  const before=await state();
  await hover('e','a');await count(2);assert.deepEqual(await state(),before);
  await page.keyboard.press('Escape');await drop();assert.deepEqual(await state(),before);
  assert.equal(await page.locator('.push-target').count(),0);
  await hover('e','a');await count(2);await drop();
  assert.deepEqual(await layout(),['eb','ad','cf']);
  await page.reload();await wait(90);
  assert.deepEqual(await layout(),['eb','ad','cf']);
  await setup(base);await hover('e','c');await count(1);await drop();
  assert.deepEqual(await layout(),['ab','ed','cf']);
  await page.keyboard.press('Control+z');assert.deepEqual(await state(),before);
  await page.keyboard.press('Control+y');assert.deepEqual(await layout(),['ab','ed','cf']);
  console.log('Preview, Escape, cascade into vacated slot, neighbours, persistence and undo/redo OK');
  // The grabbed column lands on a free day. Only the rest of the bar collides.
  const span=[card('k','保留','1',0),card('m','中间日期','1',2),
   card('n','最后一天','1',6),card('x','长任务','2',1,6,'#d15f8c')];
  await setup(span);
  const original=await state();
  const lift=async offset=>{
   const from=await bar('x').boundingBox(),to=await bar('k').boundingBox();
   const x=from.x+offset;
   await mouse.move(x,from.y+17);await mouse.down();
   await mouse.move(x,to.y+to.height/2,{steps:10});await wait(160);
  };
  await lift(54);await count(2);
  assert.deepEqual(await state(),original);
  await drop();assert.deepEqual(await layout(),['kx','mn']);
  for(const t of (await state()).tasks){
   const saved=original.tasks.find(u=>u.id===t.id);
   assert.equal(t.start,saved.start);assert.deepEqual(t.days,saved.days);
  }
  await page.keyboard.press('Control+z');assert.deepEqual(await state(),original);
  const colWidth=(await page.locator('.date.today').boundingBox()).width;
  await lift(2*colWidth+54);await count(2);await drop();
  await page.reload();await wait(90);
  assert.deepEqual(await layout(),['kx','mn']);
  console.log('Cross-row push from a free leading or middle day, offscreen end, undo and reload OK');
  const wide=[...base.slice(0,4),card('x','跨天任务','3',2,2,'#8061d5')];
  await setup(wide);await hover('x','a');await count(3);await drop();
  assert.deepEqual(await layout(),['x','abd','c']);
  for(const t of (await state()).tasks){
   const orig=wide.find(u=>u.id===t.id);
   assert.deepEqual(t.days,orig.days);assert.equal(t.start,t.id==='x'?today:orig.start);
  }
  await setup(base);await hover('b','a');await count(3);await drop();
  assert.deepEqual(await layout(),['b','ad','cf','e']);
  await setup(base);await hover('a','e');await count(1);await drop();
  assert.deepEqual(await layout(),['b','cd','af','e']);
  base[2].days[0].done=true;await setup(base,false);
  const prior=await state();await hover('e','a');assert(await page.locator('#ghost.blocked').isVisible());
  await drop();assert.deepEqual(await state(),prior);
  assert.deepEqual(errors,[]);
  console.log('Multi-day push, same-row push, last-row expansion, hidden tasks and non-overlap OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
