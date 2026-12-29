const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e));p.setDefaultTimeout(3000);
  await p.goto(pathToFileURL(resolve('index.html')).href);
  const wait=ms=>p.waitForTimeout(ms),click=sel=>p.locator(sel).click();
  const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rixu.demo.v1')));
  const today=(await load()).tasks[1].start;
  const card=(id,title,lane,day,n=1,color='#417dda')=>({
   id,title,lane,start:today+day,color,days:Array.from({length:n},(_,i)=>({text:title+' '+(i+1),done:n>1&&i===0}))
  });
  const setup=async board=>{
   await p.evaluate(v=>localStorage.setItem('rixu.demo.v1',JSON.stringify(v)),board);
   await p.reload();await wait(150);
  };
  const layout=async()=>p.locator('.row[data-id]').evaluateAll(rows=>rows.map(r=>
   Array.from(r.querySelectorAll('.bar'),el=>el.dataset.task).join('')));
  const toggle=()=>click('#autoFill');
  const checked=async val=>assert.equal(await p.locator('#autoFill').getAttribute('aria-checked'),String(val));
  const bar=id=>'[data-task="'+id+'"]';
  const drag=async(sel,dx,dy)=>{
   const r=await p.locator(sel).boundingBox();
   const x=r.x+r.width/2,y=r.y+r.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:10});await p.mouse.up();await wait(300);
  };
  const sample=[
   card('a','官网改版','1',0,5,'#8061d5'),
   card('b','用户访谈','2',0,1,'#169b82'),card('c','项目评审','2',1),card('d','收集反馈','2',2),
   card('e','资料整理','3',1),card('f','设计交付','3',2,1,'#da852c'),
   card('g','团队周会','4',0),card('h','修改提案','4',2),
   card('i','更新文档','5',0,1,'#169b82'),card('j','发布准备','5',1,4,'#d15f8c')
  ];
  await setup({tasks:sample,widths:{},show:true});
  const initial=await load();
  await checked(false);
  assert.deepEqual(await layout(),['a','bcd','ef','gh','ij']);
  await toggle();await checked(true);
  assert.deepEqual(await layout(),['a','bcd','gef','ih','j']);
  for(const t of (await load()).tasks){
   const original=sample.find(u=>u.id===t.id);
   assert.equal(t.start,original.start);assert.deepEqual(t.days,original.days);
  }
  await p.keyboard.press('Control+z');await checked(false);
  assert.deepEqual(await load(),initial);
  await p.keyboard.press('Control+y');await checked(true);
  await p.reload();await checked(true);assert.deepEqual(await layout(),['a','bcd','gef','ih','j']);
  await click(bar('b')+' .more');await click('#remove');await click('#accept');
  assert.deepEqual(await layout(),['a','gcd','ief','h','j']);
  await p.keyboard.press('Control+z');assert.deepEqual(await layout(),['a','bcd','gef','ih','j']);
  await toggle();await checked(false);
  await click(bar('b')+' .more');await click('#remove');await click('#accept');
  assert.deepEqual(await layout(),['a','cd','gef','ih','j']);
  console.log('Default off, cascading fill, whole spans, history, restart, deletion and switch off OK');
  await setup({tasks:[card('a','前期准备','1',0,2),card('b','资料整理','2',1),card('c','评审','3',1)],show:true,autoFill:true});
  const w=(await p.locator('.date.today').boundingBox()).width;
  await drag(bar('a')+' .right',-w,0);await click('#accept');await wait(260);
  assert.deepEqual(await layout(),['ab','c']);
  await drag(bar('b')+' .headline',w,0);
  assert.deepEqual(await layout(),['acb']);
  await p.keyboard.press('Control+z');assert.deepEqual(await layout(),['ab','c']);
  const hidden=card('h','已完成','1',0);hidden.days[0].done=true;
  await setup({tasks:[hidden,card('s','总结','1',1),card('t','周会','2',0)],show:false,autoFill:true});
  assert.deepEqual(await layout(),['s','t']);await click('#show');assert.deepEqual(await layout(),['hs','t']);
  for(const width of [1440,768,640,390,320]){
   await p.setViewportSize({width,height:800});await wait(80);
   const r=await p.locator('#autoFill').boundingBox(),add=await p.locator('#add').boundingBox();
   const heading=await p.locator('h1').boundingBox();
   assert(r.x>=heading.x+heading.width-1&&add.x+add.width<=width&&r.y>=0,'Header fits '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('Resize, move, hidden completion safety and header at 5 sizes OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
