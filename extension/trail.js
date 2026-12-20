(() => {
  "use strict";
  const thread = () => location.pathname.match(/^(?:\/messages)?\/(?:search\/)?(?:e2ee\/)?t\/[^/]+/)?.[0] || (location.pathname.startsWith("/messenger_media")&&threadID()?"/t/"+threadID():null);
  const host = document.createElement("div");
  const ui = host.attachShadow({mode:"closed"});
  document.documentElement.append(host);
  const style = document.createElement("style");
  style.textContent = `
    :host{all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;
      --ice:#91f3ff;--glass:linear-gradient(155deg,#ffffff29,transparent 45%,#44d9ff10),rgba(6,21,35,.82);
      --edge:inset 0 1px 0 #ffffff59,inset 0 -1px 0 #8deaff30,0 4px 18px #00122440}
    button,section{pointer-events:auto;box-sizing:border-box;color:white;font:600 14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;
      border:1px solid #d6fbff40;background:var(--glass);box-shadow:var(--edge);
      backdrop-filter:blur(22px) saturate(155%);-webkit-backdrop-filter:blur(22px) saturate(155%)}
    button{border-radius:99px;cursor:pointer;transition:background-color .16s,border-color .16s,scale .16s}
    button:hover{background-color:#103c51;border-color:#b9faffbf}
    button:focus-visible{outline:2px solid var(--ice);outline-offset:2px}
    button:active{scale:.97}
    svg{pointer-events:none;display:block;color:var(--ice);filter:drop-shadow(0 0 4px #36dfff55)}
    #jump{position:absolute;width:30px;height:30px;padding:0;border-radius:50%;box-shadow:inset 0 1px #ffffff4a}
    #jump svg{margin:auto;width:18px;height:18px}
    #show,section{position:absolute;left:50%;translate:-50% 0}
    #show{top:max(18px,env(safe-area-inset-top));height:54px;padding:0 23px 0 15px;
      font-size:17px;letter-spacing:-.35px;white-space:nowrap;display:flex;align-items:center;gap:11px}
    #show svg{width:25px;height:25px;padding:4px;border-radius:50%;background:#4ee6ff15}
    section{bottom:80px;border-radius:25px;padding:10px 11px 10px 16px;
      display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 24px);
      animation:appear .19s ease-out}
    section>div{min-width:0;overflow-wrap:anywhere}
    small{color:var(--ice);font-size:10px;letter-spacing:1.35px;display:block;margin-bottom:2px}
    section svg{flex:none;height:23px;width:23px}
    section button{background:#ffffff17;backdrop-filter:none;box-shadow:inset 0 1px 0 #ffffff15;
      border:1px solid #ffffff1f;padding:8px 14px;font-size:13px}
    section button:hover{background:#ffffff30}
    section[data-state="busy"] svg{animation:turn 1s linear infinite}
    section[data-state="done"] svg{color:#85ffe0;background:#56ffcf1c;padding:4px;border-radius:50%}
    @keyframes turn{to{rotate:360deg}}
    @keyframes appear{from{opacity:0;translate:-50% 5px}}
    @media(max-width:680px){#show{top:auto;bottom:max(58px,env(safe-area-inset-bottom))}
      section{bottom:125px;flex-wrap:wrap;gap:7px}section>div{flex:1 1 140px}}
    @media(prefers-reduced-motion:reduce){button,section,section[data-state] svg{animation:none;transition:none}}
    @media(prefers-reduced-transparency:reduce),(prefers-contrast:more){button,section{--glass:#071928;backdrop-filter:none}}
    [hidden]{display:none!important}
  `;
  function el(tag,parent,label=""){
    const node=document.createElement(tag);
    node.textContent=label;
    parent.append(node);
    return node;
  }
  ui.append(style);
  const jump=el("button",ui);
  jump.id="jump";
  jump.title="Show in chat";
  jump.setAttribute("aria-label","Show in chat");
  const svgNS="http://www.w3.org/2000/svg";
  const icon=document.createElementNS(svgNS,"svg");
  icon.setAttribute("viewBox","0 0 24 24");
  icon.setAttribute("width","17");
  icon.setAttribute("height","17");
  icon.setAttribute("aria-hidden","true");
  const lines=document.createElementNS(svgNS,"path");
  lines.setAttribute("d","M20.5 10v5a3 3 0 0 1-3 3H10l-6 3v-5a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3h7 M11 13 21 3 M15.5 3H21v5.5");
  lines.setAttribute("fill","none");
  lines.setAttribute("stroke","currentColor");
  lines.setAttribute("stroke-width","2");
  lines.setAttribute("stroke-linejoin","round");
  lines.setAttribute("stroke-linecap","round");
  icon.append(lines);
  jump.append(icon);
  const show=el("button",ui);
  show.id="show";
  show.hidden=true;
  show.append(icon.cloneNode(true),"Show in chat");
  const panel=el("section",ui);
  const badge=icon.cloneNode(true);
  panel.append(badge);
  function state(name){
    if(panel.dataset.state===name)return;
    panel.dataset.state=name;
    badge.firstChild.setAttribute("d",name==="busy"?"M12 3a9 9 0 1 1-9 9":name==="done"?"M5 12.5l4.5 4.5L19 7":lines.getAttribute("d"));
  }
  const copy=el("div",panel);
  el("small",copy,"PHOTO TRAIL");
  const status=el("div",copy);
  status.setAttribute("role","status");
  const action=el("button",panel);
  const viewer=el("button",panel,"Open viewer");
  viewer.hidden=true;
  jump.hidden=panel.hidden=true;
  let selected, job, dismissTimer;
  function notice(message,label="Dismiss",fn=()=>panel.hidden=true){
    clearTimeout(dismissTimer);
    state(label==="Stop"?"busy":"info");
    viewer.hidden=true;
    panel.hidden=false;
    status.textContent=message;
    action.textContent=label;
    action.onclick=fn;
  }
  const rect=n=>n.getBoundingClientRect();
  const visible=n=>{const r=rect(n);return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight};
  // Resolve the currently visible slide again on click, even after keyboard navigation.
  function viewerPhoto(){
    if(!thread())return;
    const mediaPage=location.pathname.startsWith("/messenger_media");
    const full=document.fullscreenElement;
    const surface=full||document;
    const selector=full||mediaPage?'img':'[role="dialog"] img,dialog[open] img';
    let best,area=0;
    function consider(img){
      if(img.closest('[hidden],[inert],[aria-hidden="true"],nav,[role="navigation"]'))return;
      const r=rect(img);
      const w=Math.min(r.right,innerWidth)-Math.max(r.left,0);
      const h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
      if(w<90||h<90||(!full&&!mediaPage&&Math.max(w,h)<Math.min(260,innerHeight*.42)))return;
      if(w*h>area&&getComputedStyle(img).visibility!=="hidden"&&getComputedStyle(img).opacity!=="0"){
        best=img;area=w*h;
      }
    }
    for(const img of surface.querySelectorAll(selector))consider(img);
    if(!best&&!full&&!mediaPage&&document.querySelector('a[download],[aria-label="Download"]')){
      for(const img of document.querySelectorAll('img:not([role="log"] img)')){
        if(!img.closest('aside,[role="complementary"]')&&img.clientHeight>innerHeight*.4)consider(img);
      }
    }
    return best;
  }
  function syncViewer(){
    const container=document.fullscreenElement||document.documentElement;
    if(host.parentNode!==container)container.append(host);
    const photo=!job&&viewerPhoto();
    show.hidden=!photo;
    if(photo)jump.hidden=true;
  }
  show.onclick=()=>{
    const img=viewerPhoto();
    if(!img||job)return syncViewer();
    show.hidden=true;
    start(img);
  };
  document.addEventListener("fullscreenchange",syncViewer);
  setInterval(syncViewer,300);
  function picture(node){
    if(!(node instanceof Element))return;
    for(let n=node,i=0;n&&i<4;i++,n=n.parentElement){
      if(n!==node&&rect(n).width>550&&!n.matches('[role="button"],a'))break;
      const img=n.matches("img")?n:n.querySelector("img:only-of-type");
      if(img&&rect(img).width>=48&&rect(img).height>=45&&
         !img.closest('[role="navigation"],nav')&&
         (img===node||n.querySelectorAll("img").length===1))return img;
    }
  }
  document.addEventListener("pointerover",e=>{
    if(e.target===host)return;
    jump.hidden=true;
    if(job||!thread()||!show.hidden)return;
    const img=picture(e.target);
    if(!img)return;
    const r=rect(img);
    if(r.left<innerWidth*.55&&r.width<300&&!img.closest('[role="complementary"],[role="dialog"],aside'))return;
    // Bound the control to the visible portion of the photo, including clipped rows.
    let left=Math.max(0,r.left),right=Math.min(innerWidth,r.right);
    let top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
    for(let n=img.parentElement;n&&n!==document.body;n=n.parentElement){
      const css=getComputedStyle(n);
      if(css.overflowX==="visible"&&css.overflowY==="visible")continue;
      const b=rect(n);
      if(css.overflowX!=="visible"){left=Math.max(left,b.left);right=Math.min(right,b.right)}
      if(css.overflowY!=="visible"){top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom)}
    }
    if(right-left<40||bottom-top<40)return;
    selected=img;
    jump.style.left=Math.floor(right-36)+"px";
    jump.style.top=Math.ceil(top+6)+"px";
    jump.hidden=false;
  },true);
  document.addEventListener("scroll",()=>jump.hidden=true,true);
  window.addEventListener("resize",()=>jump.hidden=true);
  document.addEventListener("pointerout",e=>{if(!e.relatedTarget)jump.hidden=true},true);
  jump.onclick=()=>start(selected);
  document.addEventListener("click",e=>{
    if(!e.altKey||!thread()||job||e.target===host)return;
    const img=picture(e.target);
    if(!img)return;
    e.preventDefault(); e.stopImmediatePropagation();
    start(img);
  },true);

  // Messenger's reply navigation expects the original I64 timestamp, not a date string.
  let runtime;
  function bridge(){
    if(!runtime){
      try{
        const modules=window.require?.("__debug")?.modulesMap;
        const react=modules?.["ReactDOM-prod.classic"]?.exports;
        const lookup=react?.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE?.Events?.[0];
        if(typeof lookup==="function")runtime={lookup,i64:modules.I64?.exports};
      }catch{}
    }
    return runtime;
  }
  function fiberFor(node){
    let f;
    try{f=bridge()?.lookup(node)}catch{}
    f??=node[Object.keys(node).find(k=>k.startsWith("__reactFiber$"))];
    if(!f)return;
    let root=f,paired=f;
    for(let i=0;root.return&&i<800;i++){
      root=root.return;
      if(!paired.alternate)paired=root;
    }
    if(root.alternate&&root.stateNode?.current===root.alternate)return paired.alternate;
    return f;
  }
  function keyString(value){
    if(value==null)return "";
    if(typeof value==="string"||typeof value==="bigint"||Number.isSafeInteger(value))return String(value);
    try{
      const raw=bridge()?.i64?.to_string(value);
      if(raw)return raw;
    }catch{}
    if(Array.isArray(value)&&value.length===2&&value.every(Number.isInteger))
      return String((BigInt(value[0]>>>0)<<32n)+BigInt(value[1]>>>0));
    return "";
  }
  function* parents(node,limit=500){
    let f=fiberFor(node);
    while(f&&limit-->0){
      if(f.memoizedProps)yield f.memoizedProps;
      f=f.return;
    }
  }
  function reference(p){
    const stage=p.messageID?.value;
    const a=p.attachment??p.media?.attachment??p;
    const m=p.message;
    const messageId=stage?.messageId??a.messageId??m?.messageId;
    const timestamp=stage?.timestamp??a.timestampMs??m?.timestampMs;
    const threadId=keyString(stage?.threadId??a.threadKey??m?.threadKey);
    if(!threadId||!messageId||!timestamp||typeof messageId!=="string")return;
    if(m?.messageId&&m.messageId!==messageId)return;
    for(const key of [p.thread?.threadKey,m?.threadKey,p.threadID]){
      if(key!=null&&keyString(key)!==threadId)return;
    }
    if(stage&&p.thumbnails?.length&&p.thumbnails[p.activeIndex]?.key!==p.attachmentID)return;
    return {messageId,timestamp,threadId,attachment:keyString(a.attachmentFbid??p.attachmentID)};
  }
  function photoRef(node){
    for(const p of parents(node,95)){
      if(["log","main","grid"].includes(p.role)||Array.isArray(p.items))break;
      const ref=reference(p);
      if(ref)return ref;
    }
  }
  function controller(node,id,viewer=false){
    let verified=viewer;
    for(const p of parents(node)){
      if(p.message?.threadKey!=null){
        if(keyString(p.message.threadKey)!==id)return;
        verified=true;
      }
      if(verified&&typeof p.value?.setVisibleMessage==="function")return p.value;
    }
  }
  function chatController(id){
    for(const row of document.querySelectorAll('[role="log"] :is(article,[role="article"],[role="row"])')){
      const api=controller(row,id);
      if(api)return api;
    }
  }
  const threadID=()=>location.pathname.match(/\/t\/(\d+)\/?$/)?.[1]||
    (location.pathname.startsWith("/messenger_media")?new URLSearchParams(location.search).get("thread_id"):null);
  const chatRows='[role="log"] :is(article,[role="article"],[role="row"])';
  function albumRow(row){
    return /\b\d+\s+(photos|images|attachments)\b/i.test(
      [row.getAttribute("aria-label"),row.querySelector('[aria-label*="photos" i],[aria-label*="images" i]')?.getAttribute("aria-label"),
       row.textContent.slice(0,180)].join(" "));
  }
  function markedAlbum(row){
    return albumRow(row)&&(row.matches('[aria-label*="highlighted" i]')||
      !!row.querySelector('[aria-label*="highlighted" i]'));
  }
  // Messenger can render a stack as a single article, with only the cover mounted.
  function jumpDestination(ref,alreadyMarked){
    const rows=document.querySelectorAll(chatRows);
    let fallback;
    const belongs=(record,owner)=>record&&keyString(record.threadKey??owner)===ref.threadId&&
      (record.messageId===ref.messageId||!!(ref.attachment&&keyString(record.attachmentFbid)===ref.attachment));
    for(const row of rows){
      const pictures=row.querySelectorAll("img");
      const album=albumRow(row);
      let matched=false,grouped=album,otherChat=false;
      for(const p of parents(row,100)){
        if(p.role==="log"||p.role==="main")break;
        const m=p.message;
        if(m?.threadKey!=null&&keyString(m.threadKey)!==ref.threadId){otherChat=true;break}
        matched||=!!belongs(m);
        for(const list of [p.attachments,m?.attachments,p.groupedMessages,p.messageGroup?.messages,p.bundle?.messages,p.messages]){
          if(!Array.isArray(list)||!list.length||list.length>100)continue;
          if(list===p.messages&&!album)continue;
          if(list.some(v=>belongs(v?.attachment??v?.message??v,m?.threadKey))){
            matched=true;grouped||=list.length>1;
          }
        }
        if(m?.messageId)break;
      }
      if(otherChat||(!matched&&!album&&!pictures.length))continue;
      for(const img of pictures){
        for(const q of parents(img,70)){
          if(q.role==="log"||q.role==="article")break;
          if(!q.attachment)continue;
          if(belongs(q.attachment,q.message?.threadKey)){
            matched=true;
            if(!grouped&&(!ref.attachment||keyString(q.attachment.attachmentFbid)===ref.attachment))
              return {node:img,kind:"message"};
          }
          break;
        }
      }
      if(matched)return {node:row,kind:grouped?"bundle":"message"};
      if(album&&!alreadyMarked.has(row)&&markedAlbum(row)&&row.getClientRects().length){
        fallback=fallback===undefined?row:null;
      }
    }
    if(fallback)return {node:fallback,kind:"marked"};
  }
  async function direct(target,ref,api,close){
    if(job!==target)return;
    if(threadID()!==ref.threadId){stop();return notice("This photo belongs to a different chat.")}
    notice("Opening original message…","Stop",stop);
    try{
      if(close){
        close();
        for(let i=0;i<20&&location.pathname.startsWith("/messenger_media");i++)await delay(75);
      }
      if(job!==target)return;
      if(threadID()!==ref.threadId||location.pathname.startsWith("/messenger_media")){
        stop();return notice("Return to the same conversation and try again.");
      }
      api??=chatController(ref.threadId);
      if(!api){stop();return notice("Messenger’s chat navigation is unavailable. Reopen the conversation.")}
      const request={source:"Reply",contextLine:"",highlights:[],timestamp:ref.timestamp,messageId:ref.messageId};
      const alreadyMarked=new Set(Array.from(document.querySelectorAll(chatRows)).filter(markedAlbum));
      let failed=false;
      Promise.resolve(api.setVisibleMessage(request)).catch(()=>failed=true);
      for(let i=0;i<80&&!failed;i++){
        await delay(125);
        if(job!==target)return;
        if(threadID()!==ref.threadId)return stop();
        const found=jumpDestination(ref,alreadyMarked);
        if(found)return highlight(found.node,found.kind);
      }
    }catch{}
    if(job===target){stop();notice("Messenger did not confirm the jump. No history scan started.")}
  }
  function viewerRoute(target){
    const controls=new Set([viewerPhoto(),...document.querySelectorAll('[aria-label="Download"],[aria-label="Forward"],a[download],[role="dialog"] img,[role="dialog"] video')]);
    for(const node of controls){
      if(!node||!visible(node))continue;
      for(const p of parents(node,260)){
        const stage=p.messageID?.value&&p.attachmentID;
        if(!stage&&!(p.attachment&&p.message&&typeof p.onClose==="function"))continue;
        const ref=reference(p);
        if(!ref||ref.threadId!==threadID())continue;
        if(target.info.ids.messageid&&ref.messageId!==target.info.ids.messageid)continue;
        if(target.info.ref?.attachment&&ref.attachment!==target.info.ref.attachment)continue;
        const close=node.closest('[role="dialog"]')?.querySelector('[aria-label="Close"],[aria-label="Close navigation"]');
        const link=Array.from(document.links).find(a=>a.origin===location.origin&&(a.pathname.replace(/\/$/,"")===target.path||(location.pathname.startsWith("/messenger_media")&&a.pathname.endsWith("/t/"+ref.threadId+"/")))&&!a.search&&!a.hash&&!a.target);
        const exit=typeof p.onClose==="function"?()=>p.onClose():close?()=>close.click():stage&&link?()=>link.click():null;
        if(!exit)continue;
        return {ref,exit,api:controller(node,ref.threadId,true)??chatController(ref.threadId)};
      }
    }
  }
  // Restrict the lookup to the nearest photo/message props, avoiding lists of siblings.
  function identity(img){
    const ids={};
    let fiber=fiberFor(img);
    function read(obj,depth,parent){
      if(!obj||typeof obj!=="object"||Array.isArray(obj)||depth>3)return;
      for(const k of Object.keys(obj)){
        const key=k.toLowerCase().replaceAll("_","");
        if(/^(messageid|attachmentid|photoid|mediaid|legacyattachmentid|offlineattachmentid|mid)$/.test(key)||
          (parent==="message"&&key==="id")){
          let v=obj[k];
          if(Array.isArray(v)&&v.length===2&&v.every(Number.isInteger))
            v=String((BigInt(v[0]>>>0)<<32n)+BigInt(v[1]>>>0));
          if(["string","number","bigint"].includes(typeof v)&&String(v).length>4)
            ids[key==="mid"||key==="id"?"messageid":key]??=String(v);
        }else if(/^(message|attachment|media|photo|data|item|image|metadata|messagekey|attachmentkey)$/.test(key))read(obj[k],depth+1,key);
      }
    }
    for(let n=img,i=0;n&&i<16;i++,n=n.parentElement){
      read(n.dataset,0);
      if(n.matches("a[href]")){
        const url=new URL(n.href,location.href);
        if(url.origin===location.origin&&url.pathname.replace(/\/$/,"")===thread())
          read(Object.fromEntries(url.searchParams),0);
      }
      if(n.matches('[role="article"],[role="log"],[role="row"],[role="grid"],[role="main"]'))break;
    }
    for(let i=0;fiber&&i<24;i++,fiber=fiber.return){
      const p=fiber.memoizedProps;
      if(p?.role==="log"||p?.role==="grid"||p?.role==="main"||Array.isArray(p?.items))break;
      read(p,0);
      if(ids.messageid||p?.role==="row")break;
    }
    const src=img.currentSrc||img.src;
    const file=src.split("?")[0].split("/").pop();
    const ref=photoRef(img);if(ref){ids.messageid=ref.messageId;if(ref.attachment)ids.attachmentid=ref.attachment}
    return {ids,src,ref,file:/\d{7,}_\d{7,}/.test(file)?file:null};
  }
  // Compare small RGB samples for locally decrypted photos with different blob URLs.
  const cache=new WeakMap();
  function sample(img,crop=false){
    if(!img.complete||!img.naturalWidth)return;
    const src=img.currentSrc||img.src;
    const previous=cache.get(img);
    if(previous?.src===src&&crop in previous)return previous[crop];
    let data;
    try{
      const c=document.createElement("canvas");
      c.width=c.height=16;
      const ctx=c.getContext("2d");
      ctx.imageSmoothingQuality="high";
      const w=img.naturalWidth,h=img.naturalHeight,s=Math.min(w,h);
      if(crop)ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,16,16);
      else ctx.drawImage(img,0,0,16,16);
      data=ctx.getImageData(0,0,16,16).data;
    }catch{/* Cross-origin images can still match by ID or filename. */}
    cache.set(img,{...(previous?.src===src?previous:{}),src,[crop]:data});
    return data;
  }
  function match(target,img){
    const a=target.info,b=identity(img);
    if(a.ids.messageid&&b.ids.messageid)return a.ids.messageid===b.ids.messageid?"message":null;
    if(Object.keys(a.ids).some(k=>a.ids[k]===b.ids[k]))return "attachment";
    if((a.src&&a.src===b.src)||(a.file&&a.file===b.file))return "photo";
    if(!target.data)return;
    if(similar(target.data,sample(img))||similar(target.square,sample(img,true)))return "similar";
  }
  function similar(data,pixels){
    if(!pixels||!data)return false;
    let diff=0,variation=0;
    for(let i=0;i<pixels.length;i++){
      if(i%4===3)continue;
      diff+=Math.abs(pixels[i]-data[i]);
      variation+=Math.abs(pixels[i]-pixels[i%4]);
    }
    return diff<768*9&&variation>768*12;
  }

  function conversation(source){
    const candidates=new Map();
    const logs=document.querySelectorAll('main [role="log"] [role="article"],[role="main"] [role="log"] [role="article"],main [role="log"] [role="row"],[role="main"] [role="log"] [role="row"],main [role="log"],[role="main"] [role="log"]');
    const seeds=logs.length?logs:document.querySelectorAll('[role="grid"],[role="row"],[role="article"],[role="main"] [aria-live],main [aria-live]');
    for(const seed of seeds){
      if(seed.closest('aside,nav,[role="navigation"],[role="complementary"],[role="dialog"]'))continue;
      for(let n=seed;n&&n!==document.body;n=n.parentElement){
        if(candidates.has(n))break;
        if(n.contains(source)||n.clientHeight<100||n.clientWidth<190)continue;
        if(!/auto|scroll/.test(getComputedStyle(n).overflowY))continue;
        const r=rect(n);
        if(!visible(n)||r.right<innerWidth*.36||r.left>innerWidth*.72)continue;
        const label=[n,seed,n.closest('[role="grid"]')].map(x=>x?.getAttribute("aria-label")).join(" ");
        if(/^(chats|conversations|media)\b/i.test(label.trim()))continue;
        let score=r.width/innerWidth+(n.closest('main,[role="main"]')?2:0);
        if(/messages in|messages with|chat messages|message list/i.test(label))score+=8;
        if(n.querySelector('[role="row"]')||n.closest('[role="grid"]'))score+=2;
        if(n.scrollHeight>n.clientHeight)score+=1;
        if(seed.matches('[role="article"]'))score+=6;
        if(n.closest('[role="log"]'))score+=4;
        candidates.set(n,score);
        if(n.scrollHeight>n.clientHeight)break;
      }
    }
    return [...candidates].sort((a,b)=>b[1]-a[1])[0]?.[0];
  }
  function stop(){
    job=null;
    panel.hidden=true;
  }
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&job&&!job.waiting)stop()},true);
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  // Optional page integrations. Never construct a URL or activate an unrelated link.
  function navigation(box,img,id,path){
    if(!id)return;
    // Native reply references can reach an older message without paging.
    for(const btn of box.querySelectorAll('[aria-label="Go to replied message"]')){
      let f=fiberFor(btn);
      for(let i=0;f&&i<14;i++,f=f.return){
        const p=f.memoizedProps;
        if(p?.role==="log"||p?.role==="grid")break;
        const ref=p?.replyToMessageId??p?.message?.replySourceId??p?.message?.replyToMessageId??p?.repliedMessage?.messageId;
        if(ref!=null&&String(ref)===id)return ()=>btn.click();
      }
    }
    for(const a of document.querySelectorAll('a[href*="mid="],a[href*="message_id="],a[href*="messageId="]')){
      if(a.target&&a.target!=="_self"||a.hasAttribute("download"))continue;
      const u=new URL(a.href,location.href);
      if(u.origin!==location.origin||u.pathname.replace(/\/$/,"")!==path)continue;
      if(["mid","message_id","messageId"].some(k=>u.searchParams.get(k)===id)
        &&Object.keys(a).some(k=>k.startsWith("__reactProps$")&&typeof a[k]?.onClick==="function")){
        return ()=>{
          // Give the app's router a chance to handle the link without reloading the tab.
          const preventReload=e=>{if(e.composedPath().includes(a))e.preventDefault()};
          window.addEventListener("click",preventReload);
          try{a.click()}finally{window.removeEventListener("click",preventReload)}
        };
      }
    }
    // Only use narrowly named navigation handlers in the active chat or selected photo.
    const names=["jumpToMessageId","scrollToMessageId","navigateToMessageId",
      "onJumpToMessage","jumpToMessage","scrollToMessage","navigateToMessage","onScrollToMessage"];
    function handler(value){
      if(!value||typeof value!=="object")return;
      for(const key of names){
        const fn=value[key];
        if(typeof fn==="function"&&fn.length<=1)return ()=>fn.call(value,id);
      }
    }
    for(const node of [box,box.querySelector('[role="article"] img,[role="row"] img'),box.querySelector('[role="article"],[role="row"]'),img]){
      if(!node)continue;
      let f=fiberFor(node);
      for(let i=0;f&&i<40;i++,f=f.return){
        if(f.memoizedProps?.role==="main")break;
        const run=handler(f.memoizedProps);
        if(run)return run;
        let ctx=f.dependencies?.firstContext;
        for(let j=0;ctx&&j<12;j++,ctx=ctx.next){
          const jump=handler(ctx.memoizedValue);
          if(jump)return jump;
        }
      }
    }
  }

  function chatPhotos(box){
    const log=box.closest('[role="log"]')||box.querySelector('[role="log"]');
    const area=log&&box.contains(log)?log:box;
    return Array.from(area.querySelectorAll("img")).filter(photo=>{
      if(photo.closest('aside,nav,[role="complementary"],[role="navigation"],[role="dialog"]'))return false;
      if(!log&&!photo.closest('[role="article"],[role="row"],article'))return false;
      if(/profile picture|avatar|emoji/i.test(photo.alt))return false;
      return (photo.width>=40&&photo.height>=40)||!!photo.closest('[aria-label="Open photo"]');
    });
  }
  function exactPhoto(box,id){
    if(!id)return;
    for(const photo of chatPhotos(box)){
      if(identity(photo).ids.messageid===id)return photo;
    }
  }
  function highlight(photo,kind){
    photo.scrollIntoView({block:"center",behavior:"instant"});
    photo.animate([{outline:"3px solid #00c4e6",outlineOffset:"3px",boxShadow:"0 0 16px #00d9ff70"},{outline:"3px solid transparent",outlineOffset:"7px",boxShadow:"0 0 16px transparent"}],
      {duration:1500,iterations:matchMedia("(prefers-reduced-motion: reduce)").matches?1:3});
    stop();
    notice(kind==="bundle"?"Found the photo bundle.":kind==="marked"?"Messenger highlighted this photo bundle.":kind==="similar"?"Similar photo found. Check the surrounding messages.":kind==="message"?"Found the original message.":"Found a matching photo.");
    state("done");
    dismissTimer=setTimeout(()=>{panel.hidden=true},2000);
  }
  // Let the virtual list render. Keep the old grace period for slow images
  // and an updating list, but move on quickly when the viewport settles.
  async function waitForChat(box,target){
    const start=performance.now();
    let changed=start;
    const observer=new MutationObserver(()=>changed=performance.now());
    observer.observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:["src","srcset"]});
    try{
      await delay(60);
      while(job===target&&performance.now()-start<900){
        const area=rect(box);
        const pending=Array.from(box.querySelectorAll("img")).some(img=>{
          if(img.complete||img.width<40)return false;
          const r=rect(img);
          return r.bottom>area.top&&r.top<area.bottom;
        });
        if(!pending&&performance.now()-changed>=32&&
          !box.querySelector('[aria-busy="true"],[role="progressbar"]'))break;
        await delay(25);
      }
    }finally{observer.disconnect()}
  }
  
  // Only invoke a newly displayed photo-navigation button in the installed helper.
  function helperButton(){
    const root=document.getElementById("messenger-photo-jump");
    if(!root)return;
    return Array.from((root.shadowRoot||root).querySelectorAll('button,[role="button"]')).find(b=>
      !b.disabled&&visible(b)&&/^(go to|jump to|find in|show in|view in) (original )?(message|chat|conversation)$/i.test(
        (b.getAttribute("aria-label")||b.textContent).trim()));
  }
  function sameMedia(n,info){
    if(!n?.isConnected)return false;
    const other=identity(n);
    if(info.ids.messageid&&other.ids.messageid&&info.ids.messageid!==other.ids.messageid)return false;
    return other.src===info.src||["attachmentid","mediaid","photoid"].some(k=>info.ids[k]&&info.ids[k]===other.ids[k]);
  }
  async function viaViewer(target,source){
    if(job||thread()!==target.path)return;
    job=target;
    notice("Opening the selected photo…","Stop",stop);
    const pane=mediaPane();
    if(!sameMedia(source,target.info)||!pane?.contains(source)){
      for(let i=0;i<12&&job===target&&thread()===target.path;i++){
        source=Array.from(pane?.querySelectorAll("img")||[]).find(n=>sameMedia(n,target.info));
        if(source)break;
        await delay(100);
      }
    }
    if(job!==target)return;
    if(thread()!==target.path)return stop();
    if(!pane?.contains(source||null)||!sameMedia(source,target.info)||helperButton()){
      stop();return notice("Open the original thumbnail in Media and choose Go to message.");
    }
    source.click();
    for(let i=0;i<25;i++){
      await delay(100);
      if(job!==target)return;
      if(thread()!==target.path&&threadID()!==target.path.split("/").pop())return stop();
      const route=viewerRoute(target);
      if(route)return direct(target,route.ref,route.api,route.exit);
      const button=helperButton();
      if(button){
        stop();
        button.click();
        return;
      }
    }
    stop();
    notice("Use Go to message in the photo viewer if available.");
  }
  async function start(img,manual=false){
    jump.hidden=true;
    if(!img?.isConnected||!thread()||job)return;
    const target={info:identity(img),data:sample(img),square:sample(img,true),path:thread()};
    job=target;
    if(!manual){
      if(img===viewerPhoto()||img.closest('[role="dialog"]')){
        const route=viewerRoute(target);
        if(route)return direct(target,route.ref,route.api,route.exit);
      }
      const ref=target.info.ref;
      if(ref){
        if(ref.threadId!==threadID()){stop();return notice("Chat changed. Select the photo again.")}
        const api=chatController(ref.threadId);
        if(api)return direct(target,ref,api);
      }
    }
    const dialog=img.closest('[role="dialog"]');
    if(dialog||rect(img).width>innerWidth*.54){
      target.waiting=true;
      notice("Close the photo viewer to search this chat.","Cancel",stop);
      while(job===target&&img.isConnected&&visible(img)&&thread()===target.path&&
        (dialog?.isConnected||rect(img).width>innerWidth*.54))await delay(200);
      if(job!==target)return;
      target.waiting=false;
      await delay(350);
    }
    if(job!==target)return;
    if(thread()!==target.path)return stop();
    const source=img;
    if(!manual&&!dialog&&bridge()&&document.querySelector('[role="log"] [role="article"],[role="log"] article')&&
       !source.closest('[role="log"]')){
      stop();
      return viaViewer(target,source);
    }
    let box=conversation(source);
    if(!box){
      stop();
      return notice("Open the full conversation beside Media, then try again.");
    }
    const id=target.info.ids.messageid;
    const loaded=exactPhoto(box,id);
    if(loaded)return highlight(loaded,"message");
    let run;
    try{run=navigation(box,source,id,target.path)}catch{/* Unsupported page layout. */}
    if(run&&!manual){
      notice("Opening the original message by ID…","Stop",stop);
      const deadline=performance.now()+4500;
      let failed=false;
      try{Promise.resolve(run()).catch(()=>failed=true)}catch{failed=true}
      while(!failed&&performance.now()<deadline){
        if(job!==target)return;
        if(thread()!==target.path)return stop();
        if(!box?.isConnected)box=conversation(source);
        const found=box&&exactPhoto(box,id);
        if(found)return highlight(found,"message");
        await delay(100);
      }
      if(job!==target)return;
      if(thread()!==target.path)return stop();
      if(!box?.isConnected)box=conversation(source);
      if(!box){stop();return notice("Chat is still loading. Try again when it opens.")}
    }

    if(!manual){
      for(const photo of chatPhotos(box)){
        const kind=match(target,photo);
        if(kind)return highlight(photo,kind);
      }
      stop();
      const reason=run?"Jump unconfirmed.":id?"Direct jump unavailable.":"No message ID found.";
      if(!dialog&&document.getElementById("messenger-photo-jump")){
        return viaViewer(target,source);
      }else{
        notice(reason+" No history scan started.","Search by scrolling",()=>{
          if(thread()!==target.path)return stop();
          start(img,true);
        });
        viewer.hidden=!!dialog;
        viewer.onclick=()=>viaViewer(target,source);
      }
      return;
    }
    let stalled=0,steps=0,checked=0;
    const reversed=getComputedStyle(box).flexDirection==="column-reverse";
    let newer=reversed?box.scrollTop<-5:box.scrollHeight-box.clientHeight-box.scrollTop>5;
    while(job===target){
      if(thread()!==target.path)return stop();
      if(!box.isConnected){
        box=conversation(source);
        if(!box){stop();return notice("Messenger replaced the chat. Reopen it and try again.")}
      }
      if(!target.data&&img.complete){target.data=sample(img);target.square=sample(img,true)}
      let result;
      for(const photo of chatPhotos(box)){
        if(photo===img)continue;
        checked++;
        const kind=match(target,photo);
        if(!kind)continue;
        if(!result||kind!=="similar")result={photo,kind};
        if(kind==="message"||kind==="attachment")break;
      }
      if(result)return highlight(result.photo,result.kind);
      // A previous search may have left the chat above the requested photo.
      if(newer&&stalled>=4){
        newer=false;
        stalled=0;
        notice("Checking newer messages…","Stop",stop);
        box.scrollTo({top:reversed?0:box.scrollHeight,behavior:"instant"});
        await waitForChat(box,target);
        continue;
      }
      if(stalled>=15||steps>=1500){
        stop();
        return notice(steps>=1500?"Search paused after 1,500 scrolls. Select the photo again to continue.":!checked?"No chat photos detected. Open the full conversation and try again.":!steps?"Chat did not scroll. Try loading older messages manually.":"History stopped loading after "+steps+" scrolls. Return to the latest message and retry.");
      }
      notice(stalled?"Waiting for older messages…":(run?"Jump unconfirmed":id?"Direct jump unavailable":"No message ID")+" · "+steps+" scrolls","Stop",stop);
      const before=box.scrollTop,height=box.scrollHeight;
      box.scrollBy({top:-Math.max(80,box.clientHeight*.72),behavior:"instant"});
      if(stalled)await delay(550); else await waitForChat(box,target);
      if(Math.abs(box.scrollTop-before)<1&&height===box.scrollHeight)stalled++;
      else {steps++;stalled=0}
    }
  }

  function mediaPane(){
    const scores=new Map();
    for(const img of document.querySelectorAll("img, video[poster]")){
      if(img.closest('nav,[role="navigation"],[role="log"],[role="article"],[role="dialog"]'))continue;
      const r=rect(img);
      if(r.width<48||r.height<45||r.left<innerWidth*.52||!visible(img))continue;
      for(let n=img.parentElement;n&&n!==document.body;n=n.parentElement){
        if(n.clientHeight<110||rect(n).left<innerWidth*.4)continue;
        if(!/scroll|auto/.test(getComputedStyle(n).overflowY)&&!n.matches('aside,[role="complementary"]'))continue;
        if(n.querySelector('[role="log"],[role="article"],[contenteditable="true"]'))break;
        scores.set(n,(scores.get(n)||0)+1);
        break;
      }
    }
    return Array.from(scores).sort((a,b)=>b[1]-a[1])[0]?.[0];
  }
})();
