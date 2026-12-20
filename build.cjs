const fs=require('fs'),{chromium}=require('playwright');
const script=fs.readFileSync('extension/trail.js','utf8').replace(/const thread = .*/,'const thread = () => "/t/1234";').replace(/const threadID=.*\n.*?;/,'const threadID=()=>"1234";');
const mock=`
<script>
// Synthetic page adapter for exercising the optional direct route offline.
chat.__reactFiber$demo={memoizedProps:{jumpToMessageId(id){
  const f=Array.from(chat.querySelectorAll('figure')).find(n=>n.dataset.messageId===id);
  if(!f)return;
  setTimeout(()=>{
    f.scrollIntoView({block:"center",behavior:"instant"});
    loadPhotos();
  },600);
}}};
</script>`;
fs.writeFileSync('Direct-demo.html',fs.readFileSync('template.html','utf8')
  .replace('INTERACTIVE DEMO','SIMULATED ID JUMP')
  .replace('Sample conversation','Sample conversation · simulated navigation')
  .replace('Hover over a photo and select “Find in chat” or click a thumbnail to simulate Alt-click.',
    'Choose the sunset. This example simulates a chat that can open a message by ID.')
  +mock+'<script>'+script+'</script></html>');
fs.copyFileSync('Direct-demo.html','Demo.html');
(async()=>{
const browser=await chromium.launch();
try{
const page=await browser.newPage({viewport:{width:1160,height:780}});
page.on('pageerror',e=>console.log(e));
await page.goto(require('url').pathToFileURL(process.cwd()+'/Demo.html').href);
const thumb=page.locator('aside img').first();
await thumb.hover();
await page.waitForTimeout(250);
await page.screenshot({path:'choose.png'});
const box=await thumb.boundingBox();
await page.mouse.click(box.x+box.width-20,box.y+20);
await page.mouse.move(800,115);
await page.waitForTimeout(520);
await page.screenshot({path:'search.png'});
await page.waitForTimeout(1450);
await page.screenshot({path:'found.png'});
if(!await page.evaluate(()=>document.querySelector("figure img")?.getAnimations().length))throw Error("Icon click failed");
console.log("PASS closed shadow icon click");
for(let i=0;i<6;i++){
 await page.reload();
 await page.locator('aside button').nth(i).focus();
 await page.keyboard.press('Enter');
 await page.waitForTimeout(400);
 if(!i)await page.screenshot({path:'Show-in-chat.png'});
 await page.mouse.click(580,43);
 await page.waitForFunction(i=>document.querySelectorAll('figure')[i].firstChild?.getAnimations().length>0,i,{timeout:5000});
 console.log('found',i);
}
await page.goto(require('url').pathToFileURL(process.cwd()+'/Direct-demo.html').href);
await page.evaluate(()=>{window.steps=0;chat.scrollBy=()=>steps++});
await page.locator('aside button').first().press('Enter');
await page.waitForTimeout(400);
await page.mouse.click(580,43);
await page.waitForFunction(()=>document.querySelector('figure').firstChild?.getAnimations().length>0,null,{timeout:3000});
if(await page.evaluate(()=>steps))throw Error("Direct demo scrolled through history");
console.log('PASS direct demo');
}finally{await browser.close()}
})();
