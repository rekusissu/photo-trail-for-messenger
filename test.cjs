const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const ext=require('path').resolve('extension');
(async()=>{
 const browser=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 try{
 const p=await browser.newPage();
 p.setDefaultTimeout(4500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const original=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return original.call(this,{...o,mode:'open'})}});
 const src=i=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="'+(i?'red':'blue')+'"/><circle cx="50" cy="50" r="30" fill="white"/></svg>');
 const html=`<style>main{width:650px;margin:auto}#chat{height:430px;overflow-y:auto}aside{position:absolute;right:20px;top:50px}article{height:170px}</style>
 <main><div id="chat" role="grid" aria-label="Messages in Test">
 <article role="row" data-message-id="mid.original"><img id="first" src="${src(0)}"></article>
 ${'<article role="row">Test message</article>'.repeat(9)}
 <article role="row" data-message-id="mid.duplicate"><img src="${src(1)}"></article>
 </div></main><aside><img data-message-id="mid.original" src="${src(1)}"></aside>
 <script>chat.scrollTop=chat.scrollHeight</script>`;
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}));
 await p.goto('https://www.facebook.com/messages/e2ee/t/1234/');
 const thumb=p.locator('aside img');
 const jump=p.getByRole('button',{name:'Show in chat',exact:true});
 for(const size of [48,72,100,160]){
   await p.mouse.move(1,1);
   await thumb.evaluate((n,size)=>n.width=n.height=size,size);
   await thumb.hover({position:{x:5,y:size-5}});
   const a=await thumb.boundingBox(),b=await jump.boundingBox();
   assert.ok(b.x>=a.x+5&&b.y>=a.y+5&&b.x+b.width<=a.x+a.width-5&&b.y+b.height<=a.y+a.height-5);
 }
 console.log('PASS icon inside 48–160px thumbnails');
 await jump.click();
 await p.getByText('Found the original message.').waitFor();
 assert.equal(await p.locator('#chat').evaluate(n=>n.scrollTop),0);
 console.log('PASS hover, scroll, duplicate photo with distinct message IDs');
 await p.getByText('Found the original message.').waitFor({state:'hidden',timeout:3200});
 await thumb.click({modifiers:['Alt']});
 await p.getByText('Found the original message.').waitFor();
 await p.evaluate(()=>first.parentElement.remove());
 await thumb.click({modifiers:['Alt']});
 const retry=p.getByText('Search by scrolling',{exact:true});
 await retry.waitFor();
 await p.waitForTimeout(2200);
 assert.ok(await retry.isVisible());
 console.log('PASS success auto-dismiss and replacement notice stays visible');
 await p.goto('https://www.messenger.com/t/567/');
 await p.evaluate(()=>{window.original=first.parentElement;original.remove();chat.scrollTop=chat.scrollHeight});
 await thumb.click({modifiers:['Alt']});
 const manual=p.getByText('Search by scrolling',{exact:true});
 await manual.click();
 await p.getByText('Stop',{exact:true}).click();
 const pos=await p.locator('#chat').evaluate(n=>n.scrollTop);
 await p.waitForTimeout(650);
 assert.equal(await p.locator('#chat').evaluate(n=>n.scrollTop),pos);
 console.log('PASS Alt-click and cancel');
 await p.evaluate(()=>chat.addEventListener('scroll',()=>{if(chat.scrollTop<450)chat.prepend(original)}));
 await thumb.evaluate((n,url)=>{delete n.dataset.messageId;n.src=url+'#variant'},src(0));
 await thumb.click({modifiers:['Alt']});
 await manual.click();
 await p.getByText('Similar photo found.',{exact:false}).waitFor();
 console.log('PASS visual matching');
 await p.getByText('Dismiss').click();
 await thumb.evaluate(n=>{n.dataset.messageId="mid.missing"});
 await thumb.click({modifiers:['Alt']});
 await p.evaluate(()=>history.pushState({},'', '/t/9999'));
 await p.getByText('Stop',{exact:true}).waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);
 console.log('PASS chat switch');
 async function setupJump(mode){
   await p.goto('https://www.facebook.com/messages/e2ee/t/1234/');
   await p.evaluate(mode=>{
     const row=first.parentElement;
     row.remove();
     chat.scrollTop=chat.scrollHeight;
     window.calls=[];
     window.scrolls=0;
     const scroll=chat.scrollBy.bind(chat);
     chat.scrollBy=(...args)=>{scrolls++;scroll(...args)};
     const photo=document.querySelector('aside img');
     delete photo.dataset.messageId;
     photo.__reactFiber$test={memoizedProps:{attachment:{message:{id:'mid.original'}}}};
     const jump=id=>{
       calls.push(id);
       if(mode==='reject')return Promise.reject(Error('Unavailable'));
       if(mode==='ignore')return;
       setTimeout(()=>{
         if(mode==='replace')chat.replaceWith(chat.cloneNode(true));
         document.querySelector('#chat').prepend(row);
       },250);
     };
     if(mode==='link'){
       const a=document.createElement('a');
       a.href=location.pathname+'?message_id=mid.original';
       a.__reactProps$test={onClick:()=>jump('mid.original')};
       a.onclick=a.__reactProps$test.onClick;
       chat.append(a);
     }else chat.__reactFiber$test={dependencies:{firstContext:{memoizedValue:{jumpToMessageId:jump}}}};
   },mode);
   await thumb.click({modifiers:['Alt']});
 }
 for(const mode of ['replace','link']){
   await setupJump(mode);
   await p.getByText('Found the original message.').waitFor();
   assert.deepEqual(await p.evaluate(()=>[calls,scrolls]),[['mid.original'],0]);
   console.log('PASS verified direct jump without history scrolling',mode);
 }
 await setupJump('reject');
 await manual.waitFor();assert.equal(await p.evaluate(()=>scrolls),0);await manual.click();await p.waitForFunction(()=>scrolls>0);
 await p.getByText('Stop',{exact:true}).click();
 console.log('PASS rejected jump falls back');
 await setupJump('ignore');
 await p.getByText('Stop',{exact:true}).click();
 await p.waitForTimeout(250);
 assert.equal(await p.evaluate(()=>scrolls),0);
 console.log('PASS cancelled jump');
 await setupJump('ignore');
 await manual.waitFor({timeout:6500});assert.equal(await p.evaluate(()=>scrolls),0);
 assert.equal(await p.getByText('Found the original message.').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('PASS unconfirmed jump times out without false success');
 await p.goto('https://www.facebook.com/messages/e2ee/t/1234/');
 await p.evaluate(()=>{
   const row=first.parentElement;
   row.remove();
   const side=document.querySelector("aside");
   side.style.height="300px";
   const helper=document.createElement("div");
   helper.id="messenger-photo-jump";
   document.body.append(helper);
   window.steps=0;
   chat.scrollBy=()=>steps++;
   side.querySelector("img").onclick=()=>{
     const button=document.createElement("button");
     button.textContent="Go to message";
     button.onclick=()=>chat.prepend(row);
     helper.append(button);
   };
 });
 await thumb.click({modifiers:['Alt']});
 await p.waitForFunction(()=>document.querySelector('#first'));
 assert.equal(await p.evaluate(()=>steps),0);
 console.log("PASS simulated viewer handoff without history scanning");

 for(const mode of ["fullscreen","viewer","wrong","bundle","marked"]){
   await p.goto('https://www.facebook.com/messages/e2ee/t/1234/');
   await p.evaluate(mode=>{
     const nodes=new WeakMap();
     window.require=name=>({modulesMap:{"ReactDOM-prod.classic":{exports:{__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE:{Events:[n=>nodes.get(n)]}}},I64:{exports:{to_string:x=>String(x[0]*4294967296+x[1])}}}});
     const row=first.parentElement;
     row.remove();
     chat.role="log";
     const old=chat.querySelector("article");
     old.role="article";
     window.requests=[];window.steps=0;
     chat.scrollBy=()=>steps++;
     const id=[0,1234], timestamp=[399,123456];
     const message={messageId:"mid.original",threadKey:id};
     const attachment={...message,timestampMs:timestamp,attachmentFbid:[0,9182]};
     const value={setVisibleMessage(req){
       requests.push([req.messageId,req.timestamp===timestamp,req.source,req.contextLine,req.highlights.length]);
       setTimeout(()=>{
         row.role="article";
         if(mode==="bundle"||mode==="marked"){
           row.ariaLabel="Sent 5 photos"+(mode==="marked"?", Highlighted":"");
           row.firstChild.removeAttribute("id");
           const cover={...message,messageId:"mid.cover"};
           nodes.set(row,{memoizedProps:{message:cover,groupedMessages:mode==="bundle"?[cover,message]:[]}});
         }else nodes.set(row,{memoizedProps:{message}});
         chat.prepend(row);
       },150);
     }};
     nodes.set(old,{memoizedProps:{message:{...message,messageId:"mid.other"}},return:{memoizedProps:{value}}});
     const img=document.querySelector("aside img");
     img.parentElement.style.height="350px";
     delete img.dataset.messageId;
     if(mode==="viewer"||mode==="fullscreen"){
       img.onclick=()=>{
         const modal=document.createElement("div");modal.role="dialog";
         const download=document.createElement("button");download.ariaLabel="Download";download.textContent="Download";
         const large=img.cloneNode();large.width=large.height=420;
         modal.style.cssText="position:fixed;inset:0;background:#17192d;display:grid;place-items:center";
         modal.append(download,large);document.body.append(modal);
         nodes.set(download,{memoizedProps:{attachment,message,onClose:()=>modal.remove()},return:{memoizedProps:{value}}});
       };
     }else nodes.set(img,{memoizedProps:{attachment:mode==="wrong"?{...attachment,threadKey:[0,1235]}:attachment}});
   },mode);
   if(mode==="fullscreen"){
     await thumb.click();
     const show=p.locator("#show");
     await show.waitFor();
     await p.mouse.move(10,10);
     assert.equal(await show.textContent(),"Show in chat");
     assert.ok((await show.boundingBox()).height>=48);
     assert.equal(await p.locator("#galleryLaunch,#gallery").count(),0);
     await show.click();
     await show.waitFor({state:"hidden"});
   }else await thumb.click({modifiers:["Alt"]});
   if(mode==="wrong")await p.getByText("Chat changed.",{exact:false}).waitFor();
   else if(mode==="bundle"||mode==="marked"){
     await p.getByText(/photo bundle/).waitFor();
     assert.ok(await p.evaluate(()=>chat.firstChild.getAnimations().length>0));
   }
   else await p.getByText("Found the original message.").waitFor();
   assert.deepEqual(await p.evaluate(()=>[requests,steps]),[mode==="wrong"?[]:[["mid.original",true,"Reply","",0]],0]);
   console.log("PASS native reply navigation",mode);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

