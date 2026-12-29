const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(3000);
  const errors=[];p.on('pageerror',e=>errors.push(e));
  await p.goto(pathToFileURL(resolve('index.html')).href);
  const memo=p.locator('#memo'),expand=p.locator('#expandMemo'),editor=p.locator('#memoLarge');
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rixu.demo.v1')));
  const initial=await read();delete initial.memo;
  await p.evaluate(v=>localStorage.setItem('rixu.demo.v1',JSON.stringify(v)),initial);
  await p.reload();assert.equal(await memo.inputValue(),'');
  const originalTasks=(await read()).tasks;
  const note='下班前核对进度\n明早 9:00 发出通知';
  await memo.fill(note);assert.equal((await read()).memo,note);
  await p.click('#next');assert.equal(await memo.inputValue(),note);
  await p.reload();assert.equal(await memo.inputValue(),note);
  await expand.click();assert.equal(await editor.inputValue(),note);
  const longer=note+'\n多行内容\n'.repeat(10)+'<示例>';
  await editor.fill(longer);await p.click('#accept');
  assert.equal(await memo.inputValue(),longer);
  await p.click('#undo');assert.equal(await memo.inputValue(),note);
  await p.click('#redo');assert.equal(await memo.inputValue(),longer);
  await p.click('#saved');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#exportNow')]);
  await memo.fill('');await p.reload();assert.equal(await memo.inputValue(),'');
  await p.click('#saved');
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#importNow')]);
  await chooser.setFiles(await file.path());await p.click('#accept');
  assert.equal(await memo.inputValue(),longer);
  assert.deepEqual((await read()).tasks,originalTasks);
  for(const width of [1440,1024,760,390,320]){
   await p.setViewportSize({width,height:740});
   const r=await memo.boundingBox(),btn=await expand.boundingBox(),a=await p.locator('#add').boundingBox();
   assert(r.width>65&&btn.x+btn.width<=width);
   assert(r.y>=a.y+a.height||r.x+r.width<a.x);
  }
  assert.deepEqual(errors,[]);
  console.log('Memo: legacy data, multiline input, navigation, reopen, expanded editing, undo, redo, backup restore and layout OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
