const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
require('node:fs').mkdirSync('test-results',{recursive:true});
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await b.newPage({viewport:{width:1440,height:900},locale:'zh-CN'});
let errors=[];
p.on('pageerror',e=>{console.log('ERROR',e);errors.push(e)});
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href);
const wait=ms=>p.waitForTimeout(ms),sel=s=>p.locator(s).first(),box=async s=>{const r=await sel(s).boundingBox();assert(r,s);return r};
const shot=async name=>p.screenshot({path:'test-results/'+name+'.png'});
await wait(150);p.setDefaultTimeout(2200);
const click=async s=>sel(s).click(),rect=s=>box(s), row=i=>'.row[data-r="'+i+'"] ',val=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rixu.demo.v1'))), ts=async()=>(await val()).tasks;
const center=async(s)=>{let r=await box(s);return [r.x+r.width/2,r.y+r.height/2]};
const drag=async(from,to)=>{const [x,y]=typeof from==='string'?await center(from):from;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(to[0],to[1],{steps:8});await p.mouse.up();await wait(100)};
const key=k=>p.keyboard.press(k);
const original=await ts(),today=original[1].start;
console.log('board ready',today);
await click('#saved');const [download]=await Promise.all([p.waitForEvent('download'),click('#exportNow')]);
await download.saveAs('test-results/web-backup.json');
const data=JSON.parse(require('fs').readFileSync('test-results/web-backup.json','utf8'));
assert.deepEqual(data.board.tasks,original);
await click('#options');await click('#clean');await click('#accept');
assert.equal((await ts()).length,0);
const importClick=async obj=>{
 const [picker]=await Promise.all([p.waitForEvent('filechooser'),click('#firstImport')]);
 await picker.setFiles(obj);await wait(250);
}
await importClick({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"tasks":[{"title":"x"}]}')});
assert.equal((await ts()).length,0);assert.equal(await sel('#dialog').isVisible(),false);
await importClick('test-results/web-backup.json');assert.equal(await sel('#dialog').isVisible(),true);await click('#accept');
assert.equal((await ts()).length,6);await key('Control+z');assert.equal((await ts()).length,0);
await importClick({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{任务:'早期数据',开始:'2026-12-28',颜色:'#ffaa22',记录:[{内容:'第一次',完成:true}]}]))});await click('#accept');
assert.equal((await ts())[0].title,'早期数据');await p.reload();assert.equal((await ts())[0].days[0].text,'第一次');
await click('#saved');await shot('backup-dialog');assert(await p.locator('[data-restore]').count()>0);
console.log('browser JSON export, invalid file rejection, confirmation, undo, historical format import, reload and backups OK');
assert.equal(errors.length,0);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});