(function videoInteractions(){
  'use strict';
  const root=()=>document.querySelector('#studyBlocks');
  const editing=()=>!document.body.classList.contains('reading-study') && (!root()?.classList.contains('study-board') || typeof studyEdit==='undefined' || studyEdit);
  const model=el=>typeof blockData==='function'?blockData(el.dataset.studyBlock):null;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const time=n=>{n=Math.max(0,Math.floor(n));return (n>=3600?Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0'):Math.floor(n/60))+':'+String(n%60).padStart(2,'0')};
  const button=(label,cls,text)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.title=label;b.textContent=text;return b};
  const save=()=>{if(typeof schedule==='function')schedule()};
  let session=null,gesture=null,observerFrame=0,apiPromise=null;
  const players=new Map();
  function videoURL(frame){try{const u=new URL(frame.src);return u.protocol==='https:' && /^(www\.)?youtube(-nocookie)?\.com$/.test(u.hostname)&&/^\/embed\/[\w-]{11}$/.test(u.pathname)?u:null}catch{return null}}
  function trimBoundary(which,value,start,end,duration){
    const n=Math.round(clamp(value,0,duration));
    return which==='start'?{start:Math.min(n,(end??duration)-1),end}:{start,end:Math.max(n,start+1)};
  }
  function resizeBox(g,dx,dy,minWidth){
    const west=g.kind.endsWith('w'),north=g.kind.startsWith('n'),sx=west?-1:1,sy=north?-1:1;
    const delta=(sx*dx+sy*dy/g.aspect)/(1+1/(g.aspect*g.aspect));
    let max=1800;if(west)max=Math.min(max,g.w+g.x);if(north)max=Math.min(max,g.w+g.y*g.aspect);
    const w=clamp(g.w+delta,Math.min(g.w,minWidth,max),max);
    return {w,h:w/g.aspect,x:west?g.x+g.w-w:g.x,y:north?g.y+(g.w-w)/g.aspect:g.y};
  }
  function rangeOf(frame,obj){const u=videoURL(frame);const t=obj?.lsVideoTrim;let start=Number(t?.start??u?.searchParams.get('start')??0),end=t? t.end : u?.searchParams.get('end');return {start:Number.isFinite(start)?Math.max(0,start):0,end:end==null||end===''||!Number.isFinite(Number(end))?null:Number(end)}}
  function applyTrim(frame,obj){if(!obj?.lsVideoTrim||players.get(frame)?.liveTrim)return;const u=videoURL(frame);if(!u)return;const {start,end}=rangeOf(frame,obj);if(start)u.searchParams.set('start',String(Math.floor(start)));else u.searchParams.delete('start');if(end!=null&&end>start)u.searchParams.set('end',String(Math.floor(end)));else u.searchParams.delete('end');if(frame.src!==u.href)frame.src=u.href}
  // Right-aligned HH:MM:SS digit entry. Reject overflow rather than silently
  // clamping or wrapping; a partial end time may be below the start until
  // the remaining digits make it valid.
  function appendTimeDigit(buffer,digit,duration){
    const next=buffer+digit;
    if(!/^\d{1,6}$/.test(next))return null;
    const padded=next.padStart(6,'0'),h=Number(padded.slice(0,2)),m=Number(padded.slice(2,4)),s=Number(padded.slice(4));
    const value=h*3600+m*60+s;
    return m<60&&s<60&&value<=duration?{digits:next,value}:null;
  }
  // No timeline is displayed until the real duration establishes valid
  // endpoint positions. Zero and non-finite duration are not metadata.
  function initialTrimRange(original,rawDuration){
    const duration=Math.floor(rawDuration);
    if(!Number.isSafeInteger(duration)||duration<1)return null;
    const start=clamp(Math.floor(Number(original.start)||0),0,duration-1);
    const end=original.end==null?null:clamp(Math.floor(Number(original.end)||duration),start+1,duration);
    return {duration,start,end,position:start};
  }
  const icons={
    trim:'<path d="M10 3v18M10 6H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6M13 6h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6"/>',
    play:'<path d="m8 5 12 7-12 7z"/>',
    reset:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    check:'<path d="m5 12 4 4L19 6"/>'
  };
  function icon(name){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'}
  function closeTrim(apply=true){if(session)session.close(apply)}
  function warmTrimPlayer(el){
    if(!editing()||session?.el===el)return;
    const frame=el.querySelector('.ls-video-wrap iframe.ls-video-youtube');
    if(frame)connectPlayer(frame).catch(()=>{});
  }
  function enableAPI(frame){
    const u=videoURL(frame);if(!u)return;
    if(u.searchParams.get('enablejsapi')!=='1'||u.searchParams.get('origin')!==location.origin){
      u.searchParams.set('enablejsapi','1');u.searchParams.set('origin',location.origin);frame.src=u.href;
    }
  }
  function connectPlayer(frame){
    if(players.has(frame))return players.get(frame).promise;
    const entry={player:null,promise:null,liveTrim:null,rangeTimer:0,wasPlaying:false};
    entry.promise=loadAPI().then(YT=>new Promise((resolve,reject)=>{
      if(!frame.isConnected){reject(new Error('Player removed'));return}
      let timer=setTimeout(()=>reject(new Error('Player unavailable')),12000);
      try{entry.player=new YT.Player(frame,{events:{onReady:e=>{clearTimeout(timer);entry.rangeTimer=setInterval(()=>{if(!frame.isConnected){clearInterval(entry.rangeTimer);return}const t=entry.liveTrim;if(!t||session?.el?.contains(frame))return;try{const playing=e.target.getPlayerState()===1,wasPlaying=entry.wasPlaying;entry.wasPlaying=playing;if(playing){const now=e.target.getCurrentTime();if(now<t.start-.5||(!wasPlaying&&t.end!=null&&now>=t.end))e.target.seekTo(t.start,true);else if(t.end!=null&&now>=t.end){e.target.pauseVideo();entry.wasPlaying=false}}}catch{}},160);resolve(e.target)},onError:()=>{clearTimeout(timer);reject(new Error('Video unavailable'))}}})}catch(e){clearTimeout(timer);reject(e)}
    })).catch(e=>{players.delete(frame);throw e});
    players.set(frame,entry);return entry.promise;
  }
  function togglePlayback(el){
    const frame=el.querySelector('.ls-video-wrap iframe,.ls-video-wrap video');if(!frame)return;
    if(frame.tagName==='VIDEO'){if(frame.paused)frame.play().catch(()=>{});else frame.pause();return}
    connectPlayer(frame).then(p=>{if(!frame.isConnected)return;if(p.getPlayerState()===1)p.pauseVideo();else p.playVideo()}).catch(()=>{
      // The native control strip stays available even if YouTube's API fails.
      el.classList.add('ls-video-native');el.addEventListener('pointerleave',()=>el.classList.remove('ls-video-native'),{once:true});
    });
  }
  window.__lsVideoToggle=togglePlayback;
  window.__lsVideoCloseExcept=target=>{if(session&&!session.el.contains(target))closeTrim(true)};
  window.__lsVideoCommitForDrag=el=>{if(session?.el===el)closeTrim(true)};
  function decorate(){
    observerFrame=0;
    const board=root();if(session&&(!session.el.isConnected||!editing()))closeTrim(true);
    for(const [frame,entry] of players)if(!frame.isConnected){players.delete(frame);clearInterval(entry.rangeTimer);try{entry.player?.destroy()}catch{}}
    if(!board)return;
    for(const el of board.querySelectorAll('.study-block[data-study-block]')){
      const frame=el.querySelector('.embedded-source iframe,.embedded-source video');
      if(!frame||(!videoURL(frame)&&frame.tagName!=='VIDEO'))continue;
      const wrap=frame.closest('.embedded-source');if(!wrap)continue;
      el.classList.add('ls-video-block');el.classList.toggle('ls-video-editable',editing());wrap.classList.add('ls-video-wrap');
      const youtube=Boolean(videoURL(frame));
      if(youtube){frame.classList.add('ls-video-youtube');if(session?.el!==el){applyTrim(frame,model(el));enableAPI(frame)}}
      if(!wrap.querySelector(':scope > .ls-video-surface')){
        // A cross-origin iframe cannot forward drag gestures. The transparent
        // pickup layer covers the picture, not the native bottom controls.
        const surface=button('Play or pause; drag video to move','ls-video-surface','');
        surface.addEventListener('pointerdown',e=>{if(root()?.classList.contains('study-board'))begin(e,el,'move')});
        surface.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();togglePlayback(el)}});
        wrap.append(surface);
      }
      if(youtube&&!el.querySelector(':scope > .ls-video-trimbar')){
        const bar=document.createElement('div');bar.className='ls-video-trimbar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Video trimming');
        const trim=button('Trim video','ls-video-trim-toggle','');trim.innerHTML=icon('trim');trim.setAttribute('aria-expanded','false');
        trim.addEventListener('click',e=>{e.stopPropagation();bar.classList.remove('is-unavailable');trim.title='Trim video';if(session?.el===el)closeTrim(true);else{closeTrim(true);const current=el.querySelector('.ls-video-wrap iframe');if(current)openTrim(el,current,bar,trim)}});
        trim.addEventListener('pointerenter',()=>warmTrimPlayer(el));
        el.addEventListener('pointerenter',()=>warmTrimPlayer(el));
        bar.append(trim);el.append(bar);
      }
      if(!el.querySelector(':scope > .ls-video-corner')){
        for(const corner of ['nw','ne','sw','se']){
          const h=button('Resize video '+corner,'ls-video-corner ls-video-'+corner,'');
          h.addEventListener('pointerdown',e=>begin(e,el,corner));el.append(h);
        }
      }
    }
  }
  function queue(){if(!observerFrame)observerFrame=requestAnimationFrame(decorate)}
  function begin(e,el,kind){
    if(e.button!==0||!editing()||!root()?.classList.contains('study-board')||gesture)return;
    const obj=model(el),world=el.closest('.board-world');if(!obj||!world)return;
    e.preventDefault();e.stopImmediatePropagation();if(kind!=='move')closeTrim(true);
    const selected=window.c15Selection?.()||[];
    if(kind!=='move'||!selected.includes(obj.id))window.c16Select?.(obj.id);
    const worldRect=world.getBoundingClientRect();
    const scale=worldRect.width/world.offsetWidth||1;
    const frame=el.querySelector('.ls-video-wrap iframe,.ls-video-wrap video');
    const w=el.getBoundingClientRect().width/scale;
    const aspect=frame?.tagName==='VIDEO'&&frame.videoWidth&&frame.videoHeight?frame.videoWidth/frame.videoHeight:16/9;
    const h=w/aspect;
    const ids=kind==='move'&&(window.c15Selection?.()||[]).includes(obj.id)?window.c15Selection():[obj.id];
    const items=ids.map(id=>{const node=[...world.querySelectorAll('.study-block[data-study-block]')].find(x=>x.dataset.studyBlock===id);const data=node&&model(node);return data?{node,data,x:Number(data.x)||0,y:Number(data.y)||0}:null}).filter(Boolean);
    gesture={kind,el,obj,world,items,x:Number(obj.x)||0,y:Number(obj.y)||0,w,h,aspect,scale,cx:e.clientX,cy:e.clientY,handle:e.currentTarget,id:e.pointerId,originalW:obj.w,originalH:obj.h,originalStyle:el.style.width,worldLeft:worldRect.left,worldTop:worldRect.top,moved:false};
    try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
    el.classList.add('ls-video-active-gesture');document.body.classList.add('ls-video-gesturing');
    if(kind!=='move')document.body.classList.add('ls-video-resizing');
  }
  function move(e){const g=gesture;if(!g||g.id!==e.pointerId)return;e.preventDefault();const wr=g.world.getBoundingClientRect();const dx=(e.clientX-g.cx+g.worldLeft-wr.left)/g.scale,dy=(e.clientY-g.cy+g.worldTop-wr.top)/g.scale;
    if(!g.moved&&Math.hypot(e.clientX-g.cx,e.clientY-g.cy)<(g.kind==='move'?4:2))return;
    if(!g.moved&&g.kind==='move')closeTrim(true);g.moved=true;
    if(g.kind==='move'){const mx=Math.max(dx,-Math.min(...g.items.map(i=>i.x))),my=Math.max(dy,-Math.min(...g.items.map(i=>i.y)));for(const i of g.items){i.data.x=i.x+mx;i.data.y=i.y+my;i.node.style.left=i.data.x+'px';i.node.style.top=i.data.y+'px'}}
    else{Object.assign(g.obj,resizeBox(g,dx,dy,frameMinimum(g.el)));Object.assign(g.el.style,{width:g.obj.w+'px',left:g.obj.x+'px',top:g.obj.y+'px'})}
    // Geometry is applied directly; avoid rebuilding selection and toolbars on every pointermove.
  }
  function frameMinimum(el){return el.querySelector('iframe')?200:120}
  function finish(e,cancel=false){const g=gesture;if(!g||(e?.pointerId!=null&&e.pointerId!==g.id))return;gesture=null;document.body.classList.remove('ls-video-gesturing','ls-video-resizing');g.el.classList.remove('ls-video-active-gesture');if(cancel){for(const i of g.items){i.data.x=i.x;i.data.y=i.y;i.node.style.left=i.x+'px';i.node.style.top=i.y+'px'}if(g.kind!=='move'){g.obj.w=g.originalW;g.obj.h=g.originalH;g.el.style.width=g.originalStyle}}else if(g.moved)save();else if(g.kind==='move')togglePlayback(g.el);try{if(g.handle.hasPointerCapture(g.id))g.handle.releasePointerCapture(g.id)}catch{}const els=[...g.world.querySelectorAll('.study-block')];g.world.style.minWidth=Math.max(1000,...els.map(x=>x.offsetLeft+x.offsetWidth+80))+'px';g.world.style.minHeight=Math.max(850,...els.map(x=>x.offsetTop+x.offsetHeight+120))+'px';window.c16Update?.()}
  function loadAPI(){if(window.YT?.Player)return Promise.resolve(window.YT);if(apiPromise)return apiPromise;apiPromise=new Promise((resolve,reject)=>{let count=0;const timer=setInterval(()=>{if(window.YT?.Player){clearInterval(timer);resolve(window.YT)}else if(++count>=100){clearInterval(timer);reject(new Error('YouTube player API did not load'))}},100);if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s)}}).catch(e=>{apiPromise=null;throw e});return apiPromise}
  // Animate the real shell, not a scaled/clipped picture of the controls.
  // Keep the final-width panel stable and fade it in after the shell starts
  // opening. Remove all temporary dimensions once the animation ends.
  function unfoldTrimBar(bar,panel,collapsed){
    if(!bar.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
    const width=bar.offsetWidth,height=bar.offsetHeight,panelWidth=panel.offsetWidth;
    if(!width||!height||!panelWidth)return ()=>{};
    panel.style.flex='0 0 '+panelWidth+'px';bar.classList.add('is-unfolding');
    const shell=bar.animate([
      {width:collapsed.width+'px',height:collapsed.height+'px'},
      {width:width+'px',height:height+'px'}
    ],{duration:300,easing:'cubic-bezier(.22,.75,.22,1)'});
    const content=panel.animate([{opacity:0,transform:'translateX(3px)'},{opacity:1,transform:'none'}],{duration:200,delay:85,easing:'ease-out',fill:'both'});
    let cleaned=false;
    function cleanup(){if(cleaned)return;cleaned=true;shell.cancel();content.cancel();bar.classList.remove('is-unfolding');panel.style.flex='';}
    shell.onfinish=cleanup;return cleanup;
  }
  function openTrim(el,frame,bar,trim){
    const obj=model(el),url=videoURL(frame);if(!obj||!url)return;
    const original=rangeOf(frame,obj),id=url.pathname.split('/').pop();
    let start=original.start,end=original.end,duration=0,player=null,closed=false,poll=0,position=start,previewEnd=null,ready=false,trimGesture=null;
    let digitOwner=null,digits='',digitValue=null,expanded=false,playerTouched=false,stopUnfold=()=>{};
    const originalTitle=trim.title;
    const panel=document.createElement('div');panel.className='ls-trim-panel';
    panel.innerHTML='<div class="ls-trim-main"><div class="ls-trim-track" aria-label="Video timeline"><div class="ls-trim-selection"></div><button type="button" class="ls-trim-playhead" role="slider" data-playhead aria-label="Preview position" disabled></button><button type="button" class="ls-trim-handle" role="slider" data-start aria-label="Start time" disabled><span class="ls-trim-time"></span></button><button type="button" class="ls-trim-handle" role="slider" data-end aria-label="End time" disabled><span class="ls-trim-time"></span></button></div><div class="ls-trim-ticks"><span>0:00</span><span data-length></span><span data-duration>—</span></div></div><div class="ls-trim-actions"><button type="button" data-preview title="Preview selection" aria-label="Preview selection">'+icon('play')+'</button><button type="button" data-reset title="Reset trim" aria-label="Reset trim">'+icon('reset')+'</button><button type="button" data-close title="Close and save trim" aria-label="Close and save trim">'+icon('close')+'</button></div><div class="ls-trim-status" role="status"></div>';
    const q=s=>panel.querySelector(s),a=q('[data-start]'),b=q('[data-end]'),head=q('[data-playhead]'),track=q('.ls-trim-track'),status=q('.ls-trim-status');
    const valid=()=>Number.isSafeInteger(start)&&start>=0&&(end==null||(Number.isSafeInteger(end)&&end>start))&&(!duration||(start<duration&&(end==null||end<=duration)));
    function paint(){
      const max=duration||1,stop=end??duration;
      const setHandle=(node,value,min,maxValue)=>{
        const v=clamp(value,0,max);node.style.left=(v/max*100)+'%';node.disabled=!duration;
        node.setAttribute('aria-valuemin',String(min));node.setAttribute('aria-valuemax',String(maxValue));node.setAttribute('aria-valuenow',String(v));node.setAttribute('aria-valuetext',time(v));
        const label=node.querySelector('.ls-trim-time');if(label){
          const which=node===a?'start':'end';const labelTime=digitOwner===which&&digitValue!==null?time(digitValue):time(v);if(label.textContent!==labelTime)label.textContent=labelTime;
          label.classList.toggle('ls-trim-pending',digitOwner===which&&digitValue!==null&&digitValue!==v);
        }
      };
      setHandle(a,start,0,Math.max(0,stop-1));setHandle(b,stop,Math.min(duration,start+1),duration);setHandle(head,position,0,duration);
      q('.ls-trim-selection').style.left=clamp(start/max*100,0,100)+'%';q('.ls-trim-selection').style.right=(100-clamp(stop/max*100,0,100))+'%';
      const durationLabel=duration?time(duration):'—';if(q('[data-duration]').textContent!==durationLabel)q('[data-duration]').textContent=durationLabel;const length=stop>start?time(stop-start)+' selected':'';if(q('[data-length]').textContent!==length)q('[data-length]').textContent=length;
      track.setAttribute('aria-description',duration?time(start)+' – '+time(stop)+' / '+time(duration)+' · '+length:'');
      const labelDistance=(stop-start)/max*track.offsetWidth;
      const startLabel=a.querySelector('.ls-trim-time'),endLabel=b.querySelector('.ls-trim-time');
      panel.dataset.labelLayout=labelDistance<(startLabel.offsetWidth+endLabel.offsetWidth)/2+8?'split':'normal';
      q('[data-preview]').disabled=!ready||!valid()||!duration;
    }
    function clearDigits(){digitOwner=null;digits='';digitValue=null;}
    function seek(n,commit){playerTouched=true;position=n;previewEnd=null;try{player?.pauseVideo();player?.seekTo(n,commit)}catch{}paint()}
    function updateTrim(which,value,commit){
      if(which==='playhead'){seek(clamp(Math.round(value),0,duration),commit);return}
      if(start>=duration)start=Math.max(0,duration-1);
      if(end!=null&&(end<=start||end>duration))end=null;
      ({start,end}=trimBoundary(which,value,start,end,duration));seek(which==='start'?start:end,commit);
    }
    function digitKey(which,key){
      if(digitOwner!==which){clearDigits();digitOwner=which}
      const result=key==='Backspace'?null:appendTimeDigit(digits,key,duration);
      if(key==='Backspace'){
        digits=digits.slice(0,-1);digitValue=digits?appendTimeDigit('',digits,duration)?.value??0:0;
      }else if(result){digits=result.digits;digitValue=result.value}else return;
      const v=digitValue;
      if(which==='start'?v<(end??duration):v>start)updateTrim(which,v,true);else paint();
    }
    const pointerValue=e=>{const r=track.getBoundingClientRect();return Math.round(clamp((e.clientX-r.left)/Math.max(1,r.width),0,1)*duration)};
    track.addEventListener('pointerdown',e=>{
      if(!duration||e.button!==0||trimGesture)return;e.preventDefault();clearDigits();
      stopUnfold();
      const which=e.target.closest('[data-start]')?'start':e.target.closest('[data-end]')?'end':'playhead';
      const handle=which==='start'?a:which==='end'?b:head;handle.focus({preventScroll:true});
      trimGesture={id:e.pointerId,which,start,end,position,clientX:e.clientX,moved:false,offset:which==='playhead'?0:pointerValue(e)-(which==='start'?start:end??duration)};
      track.setPointerCapture(e.pointerId);if(which==='playhead')updateTrim(which,pointerValue(e),false);else paint();
    });
    track.addEventListener('pointermove',e=>{if(trimGesture?.id!==e.pointerId)return;const g=trimGesture;if(Math.abs(e.clientX-g.clientX)>=2)g.moved=true;if(g.moved||g.which==='playhead')updateTrim(g.which,pointerValue(e)-g.offset,false)});
    track.addEventListener('pointerup',e=>{if(trimGesture?.id!==e.pointerId)return;const g=trimGesture;trimGesture=null;if(g.moved||g.which==='playhead')updateTrim(g.which,pointerValue(e)-g.offset,true);if(track.hasPointerCapture(e.pointerId))track.releasePointerCapture(e.pointerId)});
    track.addEventListener('pointercancel',e=>{if(trimGesture?.id!==e.pointerId)return;const g=trimGesture;trimGesture=null;start=g.start;end=g.end;seek(g.position,true)});
    for(const [handle,which] of [[a,'start'],[b,'end'],[head,'playhead']]){
      handle.addEventListener('blur',()=>{clearDigits();paint()});
      handle.addEventListener('keydown',e=>{
        if(!duration)return;
        if(which!=='playhead'&&(/^\d$/.test(e.key)||e.key==='Backspace')){e.preventDefault();e.stopPropagation();digitKey(which,e.key);return}
        if(e.key==='Enter'&&which!=='playhead'){e.preventDefault();clearDigits();paint();return}
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        e.preventDefault();clearDigits();
        const current=Number(handle.getAttribute('aria-valuenow'));
        const value=e.key==='Home'?0:e.key==='End'?duration:current+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?10:1);
        updateTrim(which,value,true);
      });
    }
    q('[data-preview]').onclick=()=>{if(!ready||!valid())return;clearDigits();playerTouched=true;previewEnd=end;player.seekTo(start,true);player.playVideo()};
    q('[data-reset]').onclick=()=>{clearDigits();start=0;end=null;seek(0,true)};
    q('[data-close]').onclick=()=>closeTrim(true);
    session={el,close(commit){
      if(closed)return;
      commit=Boolean(commit&&expanded&&duration&&valid());
      const changed=commit&&(start!==original.start||end!==original.end);
      closed=true;clearInterval(poll);stopUnfold();session=null;
      if(changed){obj.lsVideoTrim={start,end};save()}
      // Keep the existing player mounted. Its saved playback range is
      // enforced through the API rather than by reloading the iframe.
      if(frame.isConnected&&(playerTouched||changed)){
        const entry=players.get(frame),saved=commit?{start,end}:original;
        if(entry&&player){entry.liveTrim=saved;try{player.pauseVideo();if(changed)player.seekTo(start,true)}catch{}}
        else applyTrim(frame,obj);
      }
      el.classList.remove('ls-video-trimming','ls-video-trim-pending');bar.classList.remove('is-expanded','is-pending');trim.removeAttribute('aria-busy');trim.setAttribute('aria-expanded','false');trim.title=originalTitle;panel.remove();
      // Outside dismissal must not steal focus from the next editor.
    }};
    // Retain the collapsed icon during metadata loading. A very short request
    // shows nothing extra; a longer one gets only a subtle busy indicator.
    el.classList.add('ls-video-trim-pending');bar.classList.add('is-pending');
    trim.setAttribute('aria-busy','true');trim.title='Preparing video trim';
    function reveal(rawDuration){
      if(closed||expanded||!el.isConnected||!editing())return false;
      const range=initialTrimRange(original,rawDuration);if(!range)return false;
      ({duration,start,end,position}=range);
      // Populate a detached timeline first, then measure the final geometry
      // while hidden. Both passes finish before a visible browser frame.
      const collapsed={width:Math.min(bar.offsetWidth,el.offsetWidth),height:bar.offsetHeight};
      paint();panel.style.visibility='hidden';bar.append(panel);
      el.classList.remove('ls-video-trim-pending');el.classList.add('ls-video-trimming');
      bar.classList.remove('is-pending');bar.classList.add('is-expanded');
      trim.removeAttribute('aria-busy');trim.setAttribute('aria-expanded','true');trim.title=originalTitle;
      paint();panel.style.visibility='';expanded=true;
      // Move focus off the disappearing trigger and preserve keyboard access.
      if(document.activeElement===trim)a.focus({preventScroll:true});
      stopUnfold=unfoldTrimBar(bar,panel,collapsed);
      return true;
    }
    function fail(){
      if(closed)return;closeTrim(false);
      if(!trim.isConnected)return;
      trim.title='Video duration unavailable. Play the video, then retry trimming.';
      bar.classList.add('is-unavailable');
      setTimeout(()=>{if(trim.isConnected&&session?.el!==el){bar.classList.remove('is-unavailable');trim.title='Trim video'}},4000);
    }
    connectPlayer(frame).then(p=>{
      if(closed)return;player=p;ready=true;
      const started=Date.now();
      // Read the current player metadata before cueing, since cueing may
      // briefly reset duration to zero. It also clears any saved end bound
      // so the existing player can scrub the full video.
      let available=0;try{available=player.getDuration()}catch{}
      try{if(url.searchParams.has('end')&&!players.get(frame)?.liveTrim){playerTouched=true;player.cueVideoById({videoId:id,startSeconds:start})}}catch{}
      reveal(available);
      poll=setInterval(()=>{if(closed)return;try{
        if(!expanded)reveal(player.getDuration());
        if(!expanded&&Date.now()-started>20000){fail();return}
        if(expanded&&player.getPlayerState()===1){position=player.getCurrentTime();if(previewEnd!=null&&position>=previewEnd)player.pauseVideo();paint()}
      }catch{if(!expanded&&Date.now()-started>20000)fail()}},160);
    }).catch(fail);
  }
  // The legacy canvas and page engines must not interpret timeline keys as
  // shortcuts for deleting, creating or moving objects.
  const legacyKey=window.c17Key;
  window.c17Key=function(e){if(e.target.closest?.('.ls-video-trimbar,.ls-video-surface')||(session&&e.key==='Escape')||(gesture&&e.key==='Escape'))return true;return typeof legacyKey==='function'?legacyKey(e):false};
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&gesture){e.preventDefault();e.stopImmediatePropagation();finish(null,true)}else if(e.key==='Escape'&&session){e.preventDefault();e.stopImmediatePropagation();closeTrim(false)}},true);
  document.addEventListener('pointermove',move,true);
  document.addEventListener('pointerup',e=>finish(e),true);
  document.addEventListener('pointercancel',e=>finish(e,true),true);
  document.addEventListener('lostpointercapture',e=>{if(gesture?.handle===e.target)finish(e,true)},true);
  window.addEventListener('blur',()=>finish(null,true));
  window.addEventListener('pointerdown',e=>window.__lsVideoCloseExcept(e.target),true);
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  queue();
})();
