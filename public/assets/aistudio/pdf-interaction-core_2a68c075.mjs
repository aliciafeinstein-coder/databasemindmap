/**
 * Dimensionelle — PDF interaction core, extracted from pdf-excerpter-refined.html.
 * Technical handoff only: no toolbar, library, folders, destination chooser,
 * menus, layout, or application persistence. Retain the original visual-order
 * selection algorithms V24–V29; do not replace with browser-native selection.
 *
 * Host supplies a scrollable root element and PDF.js 4.10.38 module, with its
 * worker configured. Host may render controls anywhere. Source IDs and all
 * persistence/navigation between projects are host responsibilities.
 *
 * Example:
 *   const core = createPdfInteractionCore({root, pdfLib, sourceId,
 *     onCapture: ({capture, tool, anchor}) => showHostActions(capture, tool, anchor),
 *     onSelection: ({selection}) => showHostSelection(selection),
 *     onMarkChange: (mark) => persistInHost(mark)});
 *   await core.setDocument(pdfDocument, sourceId);
 *   await core.renderPage(1, 1.25); // host decides which pages to mount
 *   core.setTool('excerpt'); // select | excerpt | region | reference | markup
 *   // After onCapture: core.commit({outcome:'excerpt', tags:['Biology/Cell biology']})
 *   // Or core.commit({outcome:'reference', comment:'My own explanation'})
 *   // core.reveal(locator); core.destroy() on unmount.
 *
 * Normalized geometry, original quote, visual offsets and source ID are retained
 * separately from user-visible payload. No automatic duplicate source imports.
 * An anchor is a viewport rectangle for host-positioned UI; do not persist it.
 * Multi-page drag requires the intervening page text layers to be mounted.
 */

export const functionalCSS = `.pdf-interaction-root .pdf-surface{position:relative;margin:0;background:#fff;width:max-content;isolation:isolate}
.pdf-interaction-root .pdf-surface canvas{display:block}
.pdf-interaction-root .textLayer{position:absolute;inset:0;overflow:hidden;opacity:1;line-height:1;text-size-adjust:none;forced-color-adjust:none;transform-origin:0 0;z-index:4;--total-scale-factor:var(--scale-factor);--min-font-size:1;--text-scale-factor:var(--total-scale-factor)}
.pdf-interaction-root .textLayer span, .pdf-interaction-root .textLayer br{color:transparent;position:absolute;white-space:pre;cursor:text;transform-origin:0% 0%}
.pdf-interaction-root .textLayer ::selection{background:rgba(163,163,163,.4)}
.pdf-interaction-root .crop-layer{position:absolute;inset:0;z-index:6;cursor:crosshair;touch-action:none}
.pdf-interaction-root .crop-box{position:absolute;border:2px solid #111;background:rgba(17,17,17,.14);pointer-events:none}
.pdf-interaction-root .v24-selection{position:absolute;inset:0;pointer-events:none;z-index:5}
.pdf-interaction-root .v24-selection>div{position:absolute;background:rgba(244,215,105,.4);border-radius:1px}
.pdf-interaction-root .v18-marks{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:3}
.pdf-interaction-root .v18-mark.glass path{stroke:rgba(90,90,90,.45);stroke-width:.8}
.pdf-interaction-root .v18-mark.raised:not(.outline) path{stroke:#fff;stroke-width:.6}
.pdf-interaction-root .v18-handle{position:absolute;width:10px;height:10px;background:#fff;border:1.5px solid #111;border-radius:50%;transform:translate(-50%,-50%);z-index:8;cursor:move;touch-action:none;box-shadow:0 1px 3px rgba(0,0,0,.22)}`;
export const tools = Object.freeze(['select','excerpt','region','reference','markup']);
export const outcomes = Object.freeze(['excerpt','comment','both','highlight','note','reference','link']);
export const defaultAppearance = Object.freeze({style:'highlight',color:'#f4d769',opacity:.35,gap:2,width:1.2,pattern:'solid'});
export function createPdfInteractionCore({root,pdfLib,sourceId=null,onCapture=()=>{},onSelection=()=>{},onMarkChange=()=>{},onMarkFocus=()=>{},onError=console.warn,installStyles=true}={}) {
  if(!root || !pdfLib) throw new Error('root and configured PDF.js module are required');
  const svgNS='http://www.w3.org/2000/svg', marks=new Map(), abort=new AbortController();
  let r={id:sourceId,slots:new Map(),doc:null,crop:false}, pending=null, anchor16=null, focus18=null, hover18=null, edit18=null, resize18=null;
  let tool='select', generation=0;
  const style = installStyles ? document.createElement('style') : null;
  if(style){style.textContent=functionalCSS;document.head.append(style)}
  root.classList.add('pdf-interaction-root');
  const visibleExcerpt18 = s => s.original===r.id&&!s.hideHighlight18;
  function emitSelection(selection){onSelection({selection,tool});}
  function showPending(capture){pending=capture;paint18();onCapture({capture:structuredClone(capture),tool,anchor:anchor16});}

function ranges18(range){
  const groups={};
  for(const d of root.querySelectorAll('.p13-slot')){
    const layer=d.querySelector('.textLayer'),surf=d.querySelector('.pdf-surface');
    if(!layer||!surf||!range.intersectsNode(layer))continue;
    const base=surf.getBoundingClientRect(),walker=document.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
    let node,pos=0,first=null,last=null,rects=[];
    while(node=walker.nextNode()){
      const len=node.length;
      if(len&&range.intersectsNode(node)){
        const a=node===range.startContainer?range.startOffset:0,b=node===range.endContainer?range.endOffset:len;
        if(b>a){
          let aa=a,bb=b;
          while(aa<bb&&/\s/.test(node.textContent[aa]))aa++;
          while(bb>aa&&/\s/.test(node.textContent[bb-1]))bb--;
          const q=document.createRange();q.setStart(node,aa);q.setEnd(node,bb);
          for(const rect of q.getClientRects())if(rect.width>.2&&rect.height>.2)rects.push({x:(rect.left-base.left)/base.width,y:(rect.top-base.top)/base.height,w:rect.width/base.width,h:rect.height/base.height});
          if(first===null)first=pos+a;last=pos+b;
        }
      }
      pos+=len;
    }
    if(rects.length){
      const rows=[];
      for(const q of rects.sort((a,b)=>a.y-b.y||a.x-b.x)){
        const row=rows.find(p=>Math.abs(p.y+p.h/2-q.y-q.h/2)<Math.max(p.h,q.h)*.43&&q.x<=p.x+p.w+.035&&q.x+q.w>=p.x-.035);
        if(row){const x=Math.min(row.x,q.x),y=Math.min(row.y,q.y);row.w=Math.max(row.x+row.w,q.x+q.w)-x;row.h=Math.max(row.y+row.h,q.y+q.h)-y;row.x=x;row.y=y}
        else rows.push({...q});
      }
      groups[d.dataset.page]={rows,first,last};
    }
  }
  return groups;
}
function endpoint18(pageNum,offset){
  const layer=r?.slots.get(+pageNum)?.querySelector('.textLayer');if(!layer)return null;
  const walk=document.createTreeWalker(layer,NodeFilter.SHOW_TEXT);let n;
  while(n=walk.nextNode()){if(offset<=n.length)return [n,offset];offset-=n.length}
  return null;
}
function rangeFrom18(loc){
  const keys=Object.keys(loc.lines18||{}).map(Number).sort((a,b)=>a-b);if(!keys.length)return null;
  const a=endpoint18(keys[0],loc.lines18[keys[0]].first),b=endpoint18(keys.at(-1),loc.lines18[keys.at(-1)].last);
  if(!a||!b)return null;
  const q=document.createRange();q.setStart(...a);q.setEnd(...b);return q;
}
function locFrom18(range,text){
  const lines18=ranges18(range),keys=Object.keys(lines18).map(Number).sort((a,b)=>a-b);
  if(!keys.length)return null;
  return {page:keys[0],pageEnd:keys.at(-1),quote:text,lines18};
}
function geometries18(s,n,surf){
  const loc=s.loc||{},w=surf.clientWidth,h=surf.clientHeight,ap={...defaultAppearance,...s.appearance18};
  let rows=loc.lines18?.[n]?.rows;
  if(!rows&&loc.rect&&loc.page===n)rows=[loc.rect];
  if(!rows)return [];
  const text=!!loc.lines18;
  const rects=rows.map(q=>{
    const pad=text?Math.max(.8,Math.min(2,q.h*h*.12)):0;
    return {x:q.x*w-pad,y:q.y*h,width:q.w*w+2*pad,height:q.h*h,special28:q.special28};
  });
  if(!loc.visual24)rects.sort((a,b)=>a.y-b.y);
  if(text){
    const gap=Number(ap.gap);
    for(let i=0;i<rects.length;i++){
      const q=rects[i],prev=rects[i-1],next=rects[i+1];
      if(q.special28){q._y=q.y;q._h=q.height;continue}
      const top=prev&&!prev.special28&&Math.min(prev.x+prev.width,q.x+q.width)>Math.max(prev.x,q.x)&&q.y-prev.y>q.height*.4&&q.y-prev.y<q.height*2.5?(prev.y+prev.height+q.y)/2+gap/2:q.y-Math.max(0,1.6-gap/2);
      const bottom=next&&!next.special28&&Math.min(next.x+next.width,q.x+q.width)>Math.max(next.x,q.x)&&next.y-q.y>q.height*.4&&next.y-q.y<q.height*2.5?(q.y+q.height+next.y)/2-gap/2:q.y+q.height+Math.max(0,1.6-gap/2);
      q._y=top;q._h=Math.max(1,bottom-top);
    }
    rects.forEach(q=>{q.y=q._y;q.height=q._h});
  }
  return rects;
}
function unionPath18(rects){
  if(!rects.length)return '';
  const xs=[...new Set(rects.flatMap(q=>[q.x,q.x+q.width]))].sort((a,b)=>a-b);
  const ys=[...new Set(rects.flatMap(q=>[q.y,q.y+q.height]))].sort((a,b)=>a-b);
  const cells=new Set(),edges=new Map();
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    if(rects.some(q=>(xs[i]+xs[i+1])/2>=q.x&&(xs[i]+xs[i+1])/2<=q.x+q.width&&(ys[j]+ys[j+1])/2>=q.y&&(ys[j]+ys[j+1])/2<=q.y+q.height))cells.add(i+','+j);
  }
  const edge=(a,b)=>{const k=a.join(',');if(!edges.has(k))edges.set(k,[]);edges.get(k).push(b)};
  for(const k of cells){
    const [i,j]=k.split(',').map(Number);
    if(!cells.has(i+','+(j-1)))edge([i,j],[i+1,j]);
    if(!cells.has((i+1)+','+j))edge([i+1,j],[i+1,j+1]);
    if(!cells.has(i+','+(j+1)))edge([i+1,j+1],[i,j+1]);
    if(!cells.has((i-1)+','+j))edge([i,j+1],[i,j]);
  }
  let out='';
  while(edges.size){
    const start=edges.keys().next().value;let p=start.split(',').map(Number);
    out+=`M${xs[p[0]]} ${ys[p[1]]}`;let limit=edges.size+5;
    do{const k=p.join(','),a=edges.get(k);if(!a?.length)break;p=a.pop();if(!a.length)edges.delete(k);out+=`L${xs[p[0]]} ${ys[p[1]]}`}while(p.join(',')!==start&&limit-->0);
    out+='Z';
  }
  return out;
}

function paint18(){
  if(!r)return;
  for(const [n,d] of r.slots){
    const surf=d.querySelector('.pdf-surface');if(!surf)continue;
    surf.querySelector('.v18-marks')?.remove();
    surf.querySelectorAll('.p13-target,.p16-mark').forEach(x=>x.remove());
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','v18-marks');
    svg.setAttribute('viewBox',`0 0 ${surf.clientWidth} ${surf.clientHeight}`);
    const list=[...marks.values()].filter(visibleExcerpt18);
    if(pending)list.push({...pending,id:'pending18'});
    list.sort((a,b)=>Number(a.id===focus18||a.id===hover18)-Number(b.id===focus18||b.id===hover18));
    for(const s of list){
      const rects=geometries18(s,n,surf);if(!rects.length)continue;
      const ap={...defaultAppearance,...s.appearance18},g=document.createElementNS(svgNS,'g');
      g.dataset.mark18=s.id;
      g.setAttribute('class',`v18-mark ${s.id===focus18||s.id===hover18?'raised':''} ${ap.style}`);
      const paths=Number(ap.gap)===0?[unionPath18(rects)]:rects.map(q=>`M${q.x} ${q.y}h${q.width}v${q.height}h${-q.width}Z`);
      for(const path of paths){
        const p=document.createElementNS(svgNS,'path');
        p.setAttribute('d',path);
        p.setAttribute('fill',ap.style==='highlight'?ap.color:ap.style==='glass'?'rgba(255,255,255,.09)':'transparent');
        p.setAttribute('fill-opacity',ap.style==='highlight'?ap.opacity:1);
        p.setAttribute('stroke',ap.style==='outline'?ap.color:ap.style==='glass'?'rgba(255,255,255,.9)':'none');
        p.setAttribute('stroke-width',ap.style==='outline'?ap.width:ap.style==='glass'?1.4:0);
        if(ap.style==='outline'&&ap.pattern!=='solid')p.setAttribute('stroke-dasharray',ap.pattern==='dashed'?'6 4':'1 4');
        g.append(p);
      }
      svg.append(g);
    }
    surf.append(svg);
  }
  if(edit18)handles18();
}
function hits18(e){
  const surf=e.target.closest('.pdf-surface');if(!surf)return [];
  const n=+surf.closest('.p13-slot').dataset.page,b=surf.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  return [...marks.values()].filter(visibleExcerpt18).filter(s=>geometries18(s,n,surf).some(q=>x>=q.x&&x<=q.x+q.width&&y>=q.y&&y<=q.y+q.height)).sort((a,b)=>Object.values(a.loc.lines18||{}).flatMap(x=>x.rows).reduce((t,q)=>t+q.w*q.h,0)-Object.values(b.loc.lines18||{}).flatMap(x=>x.rows).reduce((t,q)=>t+q.w*q.h,0));
}
function selectionAnchor18(s){
  const d=r?.slots.get(s.loc.page),surf=d?.querySelector('.pdf-surface');if(!surf)return anchor16;
  const rect=geometries18(s,s.loc.page,surf)[0],b=surf.getBoundingClientRect();
  return rect?{left:b.left+rect.x,right:b.left+rect.x+rect.width,top:b.top+rect.y,bottom:b.top+rect.y+rect.height}:b;
}

let v24Drag=null,v24Selected=null,v24Click=-Infinity;
let v24Cache=new WeakMap();
function v26ResetGeometry(){v24Cache=new WeakMap()}



function visual24(layer){
  if(v24Cache.has(layer)){
    const c=v24Cache.get(layer),b=c.surf.getBoundingClientRect();
    if(c.baseW===b.width&&c.baseH===b.height&&c.parts.every(p=>p.node.isConnected))return c;
  }
  const surf=layer.closest('.pdf-surface'),base=surf.getBoundingClientRect(),walker=document.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
  let offset=0,node,parts=[];
  while(node=walker.nextNode()){
    const len=node.length,start=offset;offset+=len;if(!node.data.trim())continue;
    const q=document.createRange();q.selectNodeContents(node);const b=q.getBoundingClientRect();
    if(b.width<.1||b.height<.1)continue;
    const x=b.left-base.left,y=b.top-base.top,w=b.width,h=b.height,txt=node.data.trim(),font=getComputedStyle(node.parentElement).fontFamily;
    const marginal=(/^\d{1,4}$/.test(txt)&&(y>base.height*.91||y<base.height*.045)&&(x<base.width*.105||x+w>base.width*.90||Math.abs(x+w/2-base.width/2)<base.width*.06))||(h>w*3&&txt.length>5);
    parts.push({node,start,len,x,y,w,h,cy:y+h/2,font,marginal});
  }
  const bands=[];
  for(const p of parts.sort((a,b)=>a.cy-b.cy||a.x-b.x)){
    let band=bands.slice(-5).find(b=>Math.abs(b.cy-p.cy)<Math.min(b.h,p.h)*.42&&p.h<2.1*b.h&&b.h<2.1*p.h);
    if(!band){band={cy:p.cy,h:p.h,parts:[]};bands.push(band)}
    band.parts.push(p);
  }
  let lines=[];
  for(const band of bands){
    let line=null;
    for(const p of band.parts.sort((a,b)=>a.x-b.x)){
      if(!line||p.marginal||line.parts.some(q=>q.marginal)||p.x-line.right>Math.max(2,Math.min(line.h,p.h)*.9)||((p.x-line.right)>Math.min(line.h,p.h)*.24&&(p.h<line.h*.80||line.h<p.h*.80)&&p.font!==line.parts.at(-1)?.font)){
        line={x:p.x,y:p.y,right:p.x+p.w,bottom:p.y+p.h,h:p.h,parts:[]};lines.push(line);
      }
      line.parts.push(p);line.x=Math.min(line.x,p.x);line.right=Math.max(line.right,p.x+p.w);line.y=Math.min(line.y,p.y);line.bottom=Math.max(line.bottom,p.y+p.h);line.h=line.bottom-line.y;
    }
  }
  const listMarker=t=>/^(?:[•▪▫■□●○◦‣⁃∙·◆◇❖➢–—]|\d{1,3}[.)]|[a-zA-Z][.)])$/u.test(t.trim());
  for(const l of [...lines]){
    if(l.parts.length!==1||l.parts[0].marginal||!listMarker(l.parts[0].node.data))continue;
    const p=l.parts[0],near=lines.filter(q=>q!==l&&!q.parts.some(a=>a.marginal)&&q.parts.map(a=>a.node.data).join('').trim().length>=3&&q.x>=p.x+p.w-1&&q.x-(p.x+p.w)<=Math.max(q.h*2.2,p.h*2.2)&&Math.abs((q.y+q.bottom)/2-p.cy)<=q.h*.65).sort((a,b)=>Math.abs((a.y+a.bottom)/2-p.cy)*3+a.x-p.x-(Math.abs((b.y+b.bottom)/2-p.cy)*3+b.x-p.x))[0];
    if(near){p.list27=true;near.parts.unshift(p);near.x=Math.min(near.x,p.x);lines.splice(lines.indexOf(l),1)}
  }
  for(const l of lines){const p=l.parts[0];if(p&&listMarker(p.node.data)&&!p.marginal)p.list27=true}
  for(const l of [...lines]){
    if(l.parts.length!==1||l.parts[0].marginal)continue;
    const p=l.parts[0],near=lines.filter(q=>q!==l&&!q.parts.some(p=>p.marginal)&&q.h>l.h*1.35&&q.h<l.h*3.5&&Math.abs((q.y+q.bottom)/2-p.cy)<q.h*.85&&p.x>=q.x-q.h*.3&&p.x+p.w<=q.right+q.h*.6).sort((a,b)=>Math.abs((a.y+a.bottom)/2-p.cy)-Math.abs((b.y+b.bottom)/2-p.cy))[0];
    if(near){near.parts.push(p);near.parts.sort((a,b)=>a.x-b.x);near.x=Math.min(near.x,l.x);near.right=Math.max(near.right,l.right);near.y=Math.min(near.y,l.y);near.bottom=Math.max(near.bottom,l.bottom);near.h=near.bottom-near.y;lines.splice(lines.indexOf(l),1)}
  }
  for(const l of [...lines]){
    if(l.parts.length!==1)continue;const p=l.parts[0];if(!/^\p{L}$/u.test(p.node.data.trim()))continue;
    const candidates=lines.filter(q=>q!==l&&p.h>=q.h*1.65&&p.h<=q.h*12&&q.right-q.x>q.h*5&&q.parts.reduce((n,a)=>n+a.len,0)>=18&&q.x>=p.x+p.w-q.h*.9&&q.x<=p.x+p.w+q.h*1.5&&q.bottom>=p.y-q.h*.6&&q.y<=p.y+p.h+q.h*.55).sort((a,b)=>a.y-b.y||a.x-b.x);
    const q=candidates[0];if(!q||!candidates.some(a=>a!==q&&a.y>q.y+q.h*.45&&a.y<q.y+q.h*3.2))continue;
    p.drop25=true;q.parts.unshift(p);q.x=Math.min(q.x,p.x);lines.splice(lines.indexOf(l),1);
  }
  lines.sort((a,b)=>a.y-b.y||a.x-b.x);const groups=[];
  for(const l of lines){
    let best=null,score=Infinity;
    for(const g of groups){
      const p=g.lines.at(-1),dy=l.y-p.y,overlap=Math.min(l.right,p.right)-Math.max(l.x,p.x),h=Math.max(l.h,p.h);
      const aligned=Math.abs(l.x-p.x)<h*1.7||Math.abs(l.right-p.right)<h*.65||((l.right-l.x>h*10&&p.right-p.x>h*10)&&Math.abs(l.x-p.x)<h*3&&Math.abs(l.right-p.right)<h*2.5);
      if(!l.parts.some(p=>p.marginal)&&!p.parts.some(p=>p.marginal)&&dy>Math.min(l.h,p.h)*.48&&dy<h*2.15&&overlap>Math.min(l.right-l.x,p.right-p.x)*.52&&aligned&&l.h<2.2*p.h&&p.h<2.2*l.h){
        const sc=dy+Math.abs(l.x-p.x)*.15;if(sc<score){score=sc;best=g}
      }
    }
    if(!best){best={lines:[]};groups.push(best)}
    best.lines.push(l);l.group=best;
  }
  const captionStart=/^(?:fig(?:ure)?\.?|table|plate|diagram|illustration)\s*\d|^\([a-z]\)\s|^concept check\b/i;
  const textOf=l=>l.parts.map(p=>p.node.data).join('').trim();
  for(const g of groups){
    g.x=Math.min(...g.lines.map(l=>l.x));g.right=Math.max(...g.lines.map(l=>l.right));g.y=g.lines[0].y;g.bottom=Math.max(...g.lines.map(l=>l.bottom));
    g.height=g.lines.map(l=>l.h).sort((a,b)=>a-b)[Math.floor(g.lines.length/2)];
    g.font=g.lines.flatMap(l=>l.parts).filter(p=>!p.drop25).sort((a,b)=>b.len-a.len)[0]?.font||'';
    const first=textOf(g.lines[0]);
    g.excluded=g.lines.some(l=>l.parts.some(p=>p.marginal))||g.lines.some(l=>captionStart.test(textOf(l)))||/^(?:chapter\s+\d+\s*[|｜]|https?:|www\.)/i.test(first);
    const wide=g.lines.filter(l=>l.right-l.x>base.width*.29&&textOf(l).length>=27);
    g.body=!g.excluded&&wide.length>=2;
  }
  const seeds=groups.filter(g=>g.body),typical=seeds.flatMap(g=>g.lines.filter(l=>l.right-l.x>base.width*.29&&textOf(l).length>=27).map(l=>({h:l.h,w:textOf(l).length}))).sort((a,b)=>a.h-b.h);
  const sum=typical.reduce((s,t)=>s+t.w,0);let acc=0;const bodyH=typical.find(t=>(acc+=t.w)>=sum/2)?.h||0;
  if(bodyH)for(const g of seeds)if(g.height<bodyH*.86)g.body=false;
  for(const g of groups.filter(g=>!g.body&&!g.excluded)){
    const t=g.lines.map(textOf).join(' '),n=t.length;
    const near=groups.filter(q=>q.body&&Math.abs(q.x-g.x)<Math.max(11,bodyH*2.8)&&Math.min(q.right,g.right)-Math.max(q.x,g.x)>Math.min(q.right-q.x,g.right-g.x)*.65&&Math.min(Math.abs(g.y-q.bottom),Math.abs(q.y-g.bottom))<bodyH*3.2);
    if(near.length&&g.height>=bodyH*.9&&g.height<=bodyH*1.4&&(g.font===near[0].font||g.height>=bodyH*.96)&&(n>=35&&/[.!?;:]$/.test(t)||/^\d+[.)]\s+.{18,}/.test(t)))g.body=true;
  }
  const body=groups.filter(g=>g.body),lanes=[];
  for(const g of body.sort((a,b)=>(b.right-b.x)-(a.right-a.x)||a.x-b.x||a.y-b.y)){
    const w=g.right-g.x,choices=lanes.map(l=>{const overlap=Math.max(0,Math.min(l.right,g.right)-Math.max(l.x,g.x)),lw=l.right-l.x;return {l,score:overlap/Math.max(1,Math.min(w,lw)),ratio:overlap/Math.max(1,Math.max(w,lw))}}).filter(a=>a.score>=.62&&a.ratio>=.32).sort((a,b)=>b.score-a.score||b.ratio-a.ratio);
    let lane=choices[0]?.l;if(!lane){lane={x:g.x,right:g.right,groups:[]};lanes.push(lane)}lane.groups.push(g);
  }
  lanes.sort((a,b)=>a.x-b.x);
  const flow=[];for(const lane of lanes)flow.push(...lane.groups.flatMap(g=>g.lines).sort((a,b)=>a.y-b.y||a.x-b.x));
  const m={layer,surf,baseW:base.width,baseH:base.height,lines,groups,flow,parts,number:+surf.closest('.p13-slot').dataset.page};
  v24Cache.set(layer,m);return m;
}
function v24Models(){return [...root.querySelectorAll('.p13-slot .textLayer')].filter(l=>l.textContent.trim()).map(visual24).sort((a,b)=>a.number-b.number)}
function v24Distance(l,x,y){const dx=Math.max(l.x-x,0,x-l.right),dy=Math.max(l.y-y,0,y-l.bottom);return dx*dx+dy*dy*4}
function v24Nearest(lines,x,y){return lines.reduce((a,b)=>!a||v24Distance(b,x,y)<v24Distance(a,x,y)?b:a,null)}
function v24Offset(p,x,base){
  const rel=x+base.left,range=document.createRange();let lo=0,hi=p.len;
  while(lo<hi){
    const mid=(lo+hi)>>1;range.setStart(p.node,0);range.setEnd(p.node,mid+1);
    const b=range.getBoundingClientRect();let before=0;
    if(mid){range.setEnd(p.node,mid);before=range.getBoundingClientRect().right}else before=p.x+base.left;
    const center=(before+b.right)/2;
    if(rel<center)hi=mid;else lo=mid+1;
  }
  return lo;
}
function v24Hit(x,y,origin=null,strict=false){
  const models=v24Models();if(!models.length)return null;
  let m=models.reduce((a,b)=>{const dist=t=>{const q=t.surf.getBoundingClientRect();return Math.max(q.top-y,0,y-q.bottom)+Math.max(q.left-x,0,x-q.right)};return !a||dist(b)<dist(a)?b:a},null);
  if(origin&&!origin.line.group.body)m=origin.m;
  const b=m.surf.getBoundingClientRect(),px=x-b.left,py=y-b.top;
  const candidates=origin?origin.line.group.body?m.flow:origin.line.group.lines:m.lines;
  if(!candidates.length)return null;
  const hitParts=candidates.flatMap(l=>l.parts.map(p=>({l,p})));
  const actual=hitParts.filter(({p})=>!p.drop25&&px>=p.x-.4&&px<=p.x+p.w+.4&&py>=p.y-.5&&py<=p.y+p.h+.5).sort((a,b)=>Math.abs(a.p.cy-py)-Math.abs(b.p.cy-py))[0];
  if(actual)return {m,line:actual.l,p:actual.p,off:v24Offset(actual.p,px,b)};
  const cap=hitParts.find(({p})=>p.drop25&&px>=p.x-2&&px<=p.x+p.w+1&&py>=p.y-2&&py<=p.y+p.h+2);
  if(cap)return {m,line:cap.l,p:cap.p,off:v24Offset(cap.p,px,b)};
  const rowDistance=l=>Math.max(l.y-py,0,py-l.bottom);
  const ordinaryHeight=(m.flow.length?m.flow:candidates).map(l=>l.h).sort((a,b)=>a-b);
  const typical=ordinaryHeight[Math.floor(ordinaryHeight.length/2)]||12;
  const vertical=l=>rowDistance(l)<=Math.min(l.h,typical)*.55;
  const atRow=candidates.filter(vertical);
  const margin=atRow.filter(l=>px<l.x&&px>=-1&&l.group.body).sort((a,b)=>rowDistance(a)-rowDistance(b)||a.x-b.x||Math.abs((a.y+a.bottom)/2-py)-Math.abs((b.y+b.bottom)/2-py))[0];
  if(margin){const p=margin.parts[0];return {m,line:margin,p,off:0}}
  let line=v24Nearest(candidates,px,py);if(!line)return null;
  if(strict){
    const near=candidates.filter(l=>vertical(l)&&px>=l.x-Math.min(l.h,typical)*2.6&&px<=l.right+Math.min(l.h,typical)*.7);
    if(near.length)line=v24Nearest(near,px,py);
    else if(v24Distance(line,px,py)>Math.max(10,Math.min(line.h,typical)*1.15)**2)return null;
  }
  const p=line.parts.reduce((a,b)=>{const d=t=>Math.max(t.x-px,0,px-t.x-t.w)+(t.drop25&&Math.abs(py-t.cy)>t.h/2?100:0);return !a||d(b)<d(a)?b:a},null);
  return {m,line,p,off:v24Offset(p,px,b)};
}
function v26Bridge(a,b){
  if(!a||!b||a.m!==b.m||a.line.group.body||a.line.group===b.line.group)return a;
  const p=a.p;if(!/^\p{L}{1,3}$/u.test(p.node.data.trim()))return a;
  const near=a.m.flow.filter(l=>l.group.body&&p.x+p.w>=l.x-l.h*2&&p.x<=l.x+l.h*.8&&p.y<l.bottom+l.h&&p.y+p.h>l.y-l.h&&p.h>=l.h*1.45).sort((x,y)=>x.y-y.y)[0];
  if(!near)return a;
  if(!near.parts.includes(p)){const old=a.line;old.parts=old.parts.filter(q=>q!==p);near.parts.unshift(p);p.drop25=true;near.x=Math.min(near.x,p.x);a.m.lines=a.m.lines.filter(l=>l.parts.length)}
  return {...a,line:near};
}
function v24Anchor(hit){return {page:hit.m.number,offset:hit.p.start+hit.off,part:hit.p.start}}
function v24Resolve(anchor){
  const m=v24Models().find(x=>x.number===anchor.page);if(!m)return null;
  const p=m.parts.find(x=>x.start===anchor.part)||m.parts.find(x=>anchor.offset>=x.start&&anchor.offset<=x.start+x.len);
  if(!p)return null;
  const line=m.lines.find(l=>l.parts.includes(p));
  return {m,line,p,off:Math.max(0,Math.min(p.len,anchor.offset-p.start))};
}
const v28HyphenKeep='\nco-op\ne-book\ne-commerce\ne-learning\ne-mail\nfirst-aid\nfull-time\nhigh-level\nlong-term\nlow-level\nmid-level\nnon-linear\non-line\npart-time\npre-existing\nreal-time\nre-enter\nre-entry\nself-contained\nshort-term\nsub-section\ntwo-way\nup-to-date\nwell-being\nwell-known\n';
const v28Common='\na\nan\nthe\nand\nor\nbut\nfor\nnor\nyet\nso\nin\non\nat\nto\nfrom\nby\nwith\nabout\nagainst\nbetween\ninto\nthrough\nduring\nbefore\nafter\nabove\nbelow\nunder\nover\nof\nas\nis\nare\nwas\nwere\nbe\nbeen\nbeing\nhave\nhas\nhad\ndo\ndoes\ndid\ncan\ncould\nwill\nwould\nshall\nshould\nmay\nmight\nmust\nthis\nthat\nthese\nthose\nanalysis\napproach\narea\nassessment\nassume\nauthority\navailable\nbenefit\nconcept\nconsistent\nconstitutional\ncontext\ncontract\ncreate\ndata\ndefinition\nderived\ndistribution\neconomic\nenvironment\nestablished\nestimate\nevidence\nexport\nfactor\nfinancial\nformula\nfunction\nidentified\nincome\nindicate\nindividual\ninterpretation\ninvolved\nissue\nlabor\nlegal\nlegislation\nmajor\nmethod\noccur\npercent\nperiod\npolicy\nprinciple\nprocedure\nprocess\nrequired\nresearch\nresponse\nrole\nsection\nsector\nsignificant\nsimilar\nsource\nspecific\nstructure\ntheory\nvariable\nachieve\nacquisition\nadministration\naffect\nappropriate\naspect\nassistance\ncategory\nchapter\ncommission\ncommunity\ncomplex\ncomputer\nconclusion\nconduct\nconsequence\nconstruction\nconsumer\ncredit\ncultural\ndesign\ndistinction\nelement\nequation\nevaluation\nfeature\nfinal\nfocus\nimpact\ninjury\ninstitute\ninvestment\nitem\njournal\nmaintenance\nnormal\nobtain\nparticipation\nperceive\npositive\npotential\nprevious\nprimary\npurchase\nrange\nregion\nregulation\nrelevant\nresident\nresource\nrestricted\nsecurity\nsought\nselect\nsite\nstrategy\nsurvey\ntext\ntraditional\ntransfer\nalternative\ncircumstance\ncomment\ncompensation\ncomponent\nconsent\nconsiderable\nconstant\nconstraint\ncontribution\nconvention\ncoordination\ncore\ncorporate\ncorrespond\ncriteria\ndeduction\ndemonstrate\ndocument\ndominant\nemphasis\nensure\nexcluded\nframework\nfund\nillustrated\nimmigration\nimplies\ninitial\ninstance\ninteraction\njustification\nlayer\nlink\nlocation\nmaximum\nminorities\nnegative\noutcome\npartnership\nphilosophy\nphysical\nproportion\npublished\nreaction\nregistered\nreliance\nremoved\nscheme\nsequence\nsex\nshift\nspecified\nsufficient\ntask\ntechnical\ntechnique\ntechnology\nvalidity\nvolume\n';
function v28Word(w){const k='\n'+w.toLowerCase()+'\n';return v28Common.includes(k)||v28HyphenKeep.includes(k)}
function v28Text(chunks){
  let out='',prev=null;
  for(const c of chunks){
    const t=c.text;
    if(!prev){out=t;prev=c;continue}
    const a=prev.l,b=c.l,ha=a.h,hb=b.h,samePage=prev.m===c.m,dy=b.y-a.y,overlap=Math.min(a.right,b.right)-Math.max(a.x,b.x),mark=/^(?:•|[0-9]{1,3}[.)])\s/.test(t),indent=b.x-a.x;
    const paragraph=mark||(samePage&&dy>0&&overlap>0&&(dy>Math.max(ha,hb)*1.75||(/[.!?]$/.test(prev.text)&&indent>Math.max(ha,hb)*.85&&!a.parts.some(p=>p.drop25)&&!a.parts.some(p=>p.list27))))||(samePage&&dy>0&&a.group!==b.group&&Math.max(ha,hb)>Math.min(ha,hb)*1.45&&!a.parts.some(p=>p.drop25));
    const left=out.match(/([\p{L}]+)([-\u00ad])$/u),right=t.match(/^([\p{L}]+)/u);
    if(!paragraph&&left&&right){
      const l=left[1],rr=right[1],joined=l+rr;
      const keepHyphen=v28HyphenKeep.includes('\n'+(l+'-'+rr).toLowerCase()+'\n');
      const remove=left[2]==='\u00ad'||(!keepHyphen&&((v28Word(joined))||(!v28Word(l)&&!v28Word(rr)&&l.length>1&&rr.length>1)||(!v28Word(l)&&/^[a-z]/.test(rr))));
      if(remove){out=out.slice(0,-1)+t;prev=c;continue}
      if(/^[a-z]/.test(rr)&&keepHyphen){out+=t;prev=c;continue}
    }
    out+=(paragraph?'\n':' ')+t;prev=c;
  }
  return out.replace(/\u00ad/g,'').trim();
}
let v28Measure;
function v28Bounds(p,aa,bb,base,l){
  const q=document.createRange();q.setStart(p.node,aa);q.setEnd(p.node,bb);
  const b=q.getBoundingClientRect();let left=b.left,right=b.right,top=b.top,bottom=b.bottom;
  const meta=p.node.parentElement._v28Metrics;
  if(meta&&p.w>.1&&meta.w>0){
    const x=base.left+meta.x*base.width,w=meta.w*base.width;
    const f1=Math.max(0,Math.min(1,(b.left-base.left-p.x)/p.w)),f2=Math.max(f1,Math.min(1,(b.right-base.left-p.x)/p.w));
    left=x+w*f1;right=x+w*f2;
  }
  if(p.drop25){
    const cs=getComputedStyle(p.node.parentElement);
    v28Measure||=document.createElement('canvas').getContext('2d');
    if(v28Measure){
      v28Measure.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
      const mt=v28Measure.measureText(p.node.data.slice(aa,bb));
      const fa=mt.fontBoundingBoxAscent,fd=mt.fontBoundingBoxDescent,inkA=mt.actualBoundingBoxAscent,inkD=mt.actualBoundingBoxDescent;
      if(fa+fd>0&&inkA+inkD>0){
        const sy=b.height/(fa+fd),baseline=meta?base.top+meta.baseline*base.height:b.top+fa*sy;
        top=baseline-inkA*sy;bottom=baseline+inkD*sy;
        const sc=(right-left)/Math.max(.01,mt.width),ll=left-mt.actualBoundingBoxLeft*sc,rr=left+mt.actualBoundingBoxRight*sc;
        if(rr>ll){left=ll;right=rr}
      }
    }
    const model=visual24(p.node.parentElement.closest('.textLayer')),below=model.lines.filter(x=>x!==l&&x.y>l.y+l.h*.4&&x.x<p.x+p.w*.5&&x.right>p.x).sort((x,y)=>x.y-y.y)[0];
    if(below)bottom=Math.min(bottom,base.top+below.y-.5);
    if(bottom<=top){top=b.top;bottom=Math.min(b.bottom,below?base.top+below.y-.5:b.bottom)}
  }
  return {left,right,top,bottom,width:right-left,height:bottom-top};
}
function v24Build(a,b){
  if(!a||!b)return null;
  const models=v24Models();let entries=[];
  if(!models.includes(a.m))a=v24Resolve(v24Anchor(a));
  if(!models.includes(b.m))b=v24Resolve(v24Anchor(b));
  if(!a||!b||!a.line||!b.line)return null;
  if(!a.line.group.body){if(a.m!==b.m||a.line.group!==b.line.group)return null;entries=a.line.group.lines.map(l=>({m:a.m,l}))}
  else{
    if(!b.line.group.body)return null;
    const lo=Math.min(a.m.number,b.m.number),hi=Math.max(a.m.number,b.m.number);
    for(let n=lo;n<=hi;n++){const m=models.find(t=>t.number===n);if(!m)return null;entries.push(...m.flow.map(l=>({m,l})))}
  }
  let ia=entries.findIndex(t=>t.m===a.m&&t.l===a.line),ib=entries.findIndex(t=>t.m===b.m&&t.l===b.line);
  if(ia<0||ib<0)return null;
  if(ia>ib||(ia===ib&&(a.line.parts.indexOf(a.p)>a.line.parts.indexOf(b.p)||a.p===b.p&&a.off>b.off))){[a,b]=[b,a];[ia,ib]=[ib,ia]}
  const lines18={},chunks=[],bounds=[];
  for(let i=ia;i<=ib;i++){
    const {m,l}=entries[i],base=m.surf.getBoundingClientRect();
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,t='',last=null;
    const p0=i===ia?l.parts.indexOf(a.p):0,p1=i===ib?l.parts.indexOf(b.p):l.parts.length-1;
    for(let j=p0;j<=p1;j++){
      const p=l.parts[j],s=i===ia&&p===a.p?a.off:0,e=i===ib&&p===b.p?b.off:p.len;
      if(e<=s)continue;
      let str=p.node.data.slice(s,e);
      if(last?.list27&&!/\s$/.test(t)&&!/^\s/.test(str))t+=' ';
      else if(last&&!last.drop25&&p.x-last.x-last.w>Math.max(.7,Math.min(p.h,last.h)*.15)&&!(/\s$/.test(t)||/^\s/.test(str)))t+=' ';
      if(p.list27&&s===0&&e===p.len&&/^[•▪▫■□●○◦‣⁃∙·◆◇❖➢]$/u.test(str.trim()))str='• ';
      t+=str;last=p;
      let aa=s,bb=e;
      while(aa<bb&&/\s/.test(p.node.data[aa]))aa++;
      while(bb>aa&&/\s/.test(p.node.data[bb-1]))bb--;
      if(bb<=aa)continue;
      const box=v28Bounds(p,aa,bb,base,l);
      if(box.width<.1||box.height<.1)continue;
      if(p.drop25||p.list27){
        const g=lines18[m.number]||={rows:[],first:a.m===m?a.p.start+a.off:0,last:b.m===m?b.p.start+b.off:m.parts.reduce((v,p)=>Math.max(v,p.start+p.len),0)};
        g.rows.push({x:(box.left-base.left)/base.width,y:(box.top-base.top)/base.height,w:box.width/base.width,h:box.height/base.height,special28:!!p.drop25,region:l.group.body?'body':'label'});
        bounds.push({left:box.left,right:box.right,top:box.top,bottom:box.bottom});
        continue;
      }
      left=Math.min(left,box.left);right=Math.max(right,box.right);top=Math.min(top,box.top);bottom=Math.max(bottom,box.bottom);
    }
    if(t.trim())chunks.push({text:t.trim().replace(/^(•|[0-9]{1,3}[.)])\s+/u,'$1 '),m,l});
    if(!Number.isFinite(left))continue;
    bounds.push({left,right,top,bottom});
    const g=lines18[m.number]||={rows:[],first:a.m===m?a.p.start+a.off:0,last:b.m===m?b.p.start+b.off:m.parts.reduce((v,p)=>Math.max(v,p.start+p.len),0)};
    g.rows.push({x:(left-base.left)/base.width,y:(top-base.top)/base.height,w:(right-left)/base.width,h:(bottom-top)/base.height,region:l.group.body?'body':'label'});
  }
  const pages=Object.keys(lines18).map(Number).sort((a,b)=>a-b),text=v28Text(chunks);
  if(!text||!pages.length)return null;
  return {text,loc:{page:pages[0],pageEnd:pages.at(-1),quote:text,lines18,visual24:{start:v24Anchor(a),end:v24Anchor(b)}},anchor:{left:Math.min(...bounds.map(b=>b.left)),right:Math.max(...bounds.map(b=>b.right)),top:bounds[0].top,bottom:bounds[0].bottom}};
}

function v24Clear(){v24Selected=null;root.querySelectorAll('.v24-selection').forEach(e=>e.remove())}
function v24Preview(result){
  root.querySelectorAll('.v24-selection').forEach(e=>e.remove());
  if(!result)return;
  for(const [n,g] of Object.entries(result.loc.lines18)){
    const surf=r.slots.get(+n)?.querySelector('.pdf-surface');if(!surf)continue;
    const box=document.createElement('div');box.className='v24-selection';
    for(const q of g.rows){
      const x=document.createElement('div');
      Object.assign(x.style,{left:`calc(${q.x*100}% - 1px)`,top:q.y*100+'%',width:`calc(${q.w*100}% + 2px)`,height:q.h*100+'%'});
      box.append(x);
    }
    surf.append(box);
  }
}

function v24Resize(s,k,e){
  const loc=resize18.orig,a=v24Resolve(loc.visual24?.start),b=v24Resolve(loc.visual24?.end),fixed=k==='start'?b:a;
  if(!fixed)return;
  const hit=v24Hit(e.clientX,e.clientY,fixed),v=k==='start'?v24Build(hit,fixed):v24Build(fixed,hit);
  if(v){s.loc=v.loc;s.text=v.text}
}
function cropLayer(d){
  const surf=d.querySelector('.pdf-surface'),c=surf?.querySelector('canvas');
  if(!surf||!c||surf.querySelector('.crop-layer'))return;
  const o=document.createElement('div');o.className='crop-layer';surf.append(o);
  let start=null,box;
  const point=e=>{const b=o.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}};
  const bounds=p=>({x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(start.x-p.x),h:Math.abs(start.y-p.y)});
  o.onpointerdown=e=>{if(e.button!==0)return;start=point(e);o.setPointerCapture(e.pointerId);o.querySelector('.crop-box')?.remove();box=document.createElement('div');box.className='crop-box';o.append(box)};
  o.onpointermove=e=>{if(!start)return;const b=bounds(point(e));Object.assign(box.style,{left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%'})};
  o.onpointerup=e=>{
    if(!start)return;
    const b=bounds(point(e));start=null;
    if(b.w<.008||b.h<.008){box?.remove();return}
    const out=document.createElement('canvas');
    out.width=Math.max(1,Math.round(c.width*b.w));out.height=Math.max(1,Math.round(c.height*b.h));
    out.getContext('2d').drawImage(c,c.width*b.x,c.height*b.y,c.width*b.w,c.height*b.h,0,0,out.width,out.height);
    anchor16=box.getBoundingClientRect();
    showPending({source:r.id,type:'image',image:out.toDataURL('image/png'),loc:{page:+d.dataset.page,rect:b},title:`Diagram · page ${d.dataset.page}`});
  };
  o.onpointercancel=()=>{start=null;box?.remove()};
}

function handles18(){
  root.querySelectorAll('.v18-handle').forEach(x=>x.remove());
  const s=marks.get(edit18);if(!s)return;
  const loc=s.loc,keys=Object.keys(loc.lines18||{}).map(Number).sort((a,b)=>a-b);
  function put(n,x,y,k){
    const surf=r.slots.get(n)?.querySelector('.pdf-surface');if(!surf)return;
    const el=document.createElement('div');el.className='v18-handle';el.dataset.handle18=k;
    el.style.left=x*100+'%';el.style.top=y*100+'%';surf.append(el);
  }
  if(keys.length){
    const a=loc.lines18[keys[0]].rows[0],b=loc.lines18[keys.at(-1)].rows.at(-1);
    put(keys[0],a.x,a.y,'start');put(keys.at(-1),b.x+b.w,b.y+b.h,'end');
  }else if(loc.rect){
    const q=loc.rect;
    for(const [k,x,y] of [['nw',0,0],['n',.5,0],['ne',1,0],['e',1,.5],['se',1,1],['s',.5,1],['sw',0,1],['w',0,.5]])put(loc.page,q.x+q.w*x,q.y+q.h*y,k);
  }
}



  function v24Confirm(result,type='text'){
    if(!result)return;
    v24Clear();anchor16=result.anchor;
    showPending({source:r.id,type,text:result.text,loc:result.loc,title:result.text.replace(/\s+/g,' ').slice(0,65)});
  }
  function setTool(next){
    if(!tools.includes(next))throw Error('Unknown tool '+next);
    tool=next;r.crop=next==='region';
    root.querySelectorAll('.crop-layer').forEach(x=>x.remove());
    if(r.crop)for(const d of r.slots.values())cropLayer(d);
    else if(v24Selected&&next!=='select')v24Confirm(v24Selected);
    return tool;
  }
  function cancel(){pending=null;v24Clear();root.querySelectorAll('.crop-box').forEach(x=>x.remove());paint18();emitSelection(null);}
  function commit({outcome=tool==='reference'?'reference':tool==='markup'?'highlight':'excerpt',comment='',tags=[],targetId=null,appearance={},id=crypto.randomUUID()}={}){
    if(!pending)throw Error('No active capture');
    if(!outcomes.includes(outcome))throw Error('Unknown outcome');
    if(outcome==='link'&&!targetId)throw Error('Link requires an existing target ID');
    const c=pending, includesContent=['excerpt','both'].includes(outcome);
    const mark={id,kind:'excerpt',original:c.source,excerptType:c.type,outcome,
      title:c.title,loc:structuredClone(c.loc),text:c.text||'',image:c.image||null,
      comment,tags:[...tags],targetId,appearance18:{...defaultAppearance,...appearance},
      content:includesContent?(c.type==='image'?{type:'image',image:c.image}:{type:'text',text:c.text}):null};
    marks.set(id,mark);cancel();onMarkChange(structuredClone(mark));return structuredClone(mark);
  }
  function registerMark(mark){if(!mark?.id||!mark.loc)throw Error('Mark needs id and locator');marks.set(mark.id,structuredClone(mark));paint18()}
  function removeMark(id){marks.delete(id);if(edit18===id)edit18=null;if(focus18===id)focus18=null;root.querySelectorAll('.v18-handle').forEach(x=>x.remove());paint18()}
  function updateMark(id,updates){const mark=marks.get(id);if(!mark)return null;Object.assign(mark,updates);paint18();onMarkChange(structuredClone(mark));return structuredClone(mark)}
  function beginEdit(id){if(!marks.has(id))return false;edit18=id;paint18();return true}
  function endEdit(){edit18=null;root.querySelectorAll('.v18-handle').forEach(x=>x.remove());}
  async function setDocument(doc,id=sourceId){
    generation++;v24Drag=null;for(const d of r.slots.values()){d.pdf21Task?.cancel?.();d.remove()}
    r={id,doc,slots:new Map(),crop:tool==='region'};cancel();focus18=hover18=edit18=resize18=null;v26ResetGeometry();
    return doc.numPages;
  }
  function unmountPage(n){
    if(v24Drag||resize18)return false;
    const d=r.slots.get(+n);if(!d)return false;d.pdf21Task?.cancel?.();d.remove();r.slots.delete(+n);v26ResetGeometry();return true;
  }
  // Rendering keeps the original PDF.js text layer and per-span glyph metrics.
  async function renderPage(n,scale=1,mount=root){
    if(!r.doc)throw Error('Set a PDF document first');
    n=Number(n);
    if(r.slots.has(n)&&!unmountPage(n))return r.slots.get(n);
    const current=generation, p=await r.doc.getPage(n);
    if(current!==generation)return null;
    const vp=p.getViewport({scale}),d=document.createElement('div');d.className='p13-slot';d.dataset.page=n;
    const surf=document.createElement('div');surf.className='pdf-surface';
    Object.assign(surf.style,{position:'relative',width:vp.width+'px',height:vp.height+'px'});
    const c=document.createElement('canvas'),ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(2000000/Math.max(1,vp.width*vp.height)),4096/Math.max(1,vp.width,vp.height));
    c.width=Math.max(1,Math.floor(vp.width*ratio));c.height=Math.max(1,Math.floor(vp.height*ratio));
    Object.assign(c.style,{width:vp.width+'px',height:vp.height+'px',display:'block'});surf.append(c);
    const layer=document.createElement('div');layer.className='textLayer';layer.style.setProperty('--scale-factor',vp.scale);surf.append(layer);d.append(surf);mount.append(d);r.slots.set(n,d);
    try{
      d.pdf21Task=p.render({canvasContext:c.getContext('2d'),viewport:vp,transform:ratio===1?null:[ratio,0,0,ratio,0,0]});
      await d.pdf21Task.promise;
      const content=await p.getTextContent(),tl=new pdfLib.TextLayer({textContentSource:content,container:layer,viewport:vp});
      await tl.render();
      const items=content.items.filter(q=>typeof q.str==='string'&&q.str.length),divs=tl.textDivs||[...layer.querySelectorAll('span')];
      let k=0;
      for(const div of divs){
        const t=div.textContent;if(!t)continue;
        const found=items.slice(k,k+12).findIndex(q=>q.str===t);
        if(found<0)continue;
        const item=items[k+found];k+=found+1;
        if(!item.transform||Math.abs(item.transform[1])>Math.abs(item.transform[0])*.05||item.dir==='rtl')continue;
        const pos=vp.convertToViewportPoint(item.transform[4],item.transform[5]);
        div._v28Metrics={x:pos[0]/vp.width,baseline:pos[1]/vp.height,w:item.width*vp.scale/vp.width,h:item.height*vp.scale/vp.height};
      }

      if(current!==generation||!d.isConnected)return null;
      if(r.crop)cropLayer(d);v26ResetGeometry();paint18();return d;
    }catch(e){if(e.name!=='RenderingCancelledException')onError(e);if(r.slots.get(n)===d)r.slots.delete(n);d.remove();throw e}
    finally{d.pdf21Task=null}
  }
  async function reveal(loc,{scale=1}={}){
    if(!loc?.page)return false;
    if(!r.slots.has(loc.page))await renderPage(loc.page,scale);
    const surf=r.slots.get(loc.page)?.querySelector('.pdf-surface');if(!surf)return false;
    const q=loc.lines18?.[loc.page]?.rows?.[0]||loc.rect;
    if(q){const b=surf.getBoundingClientRect(),m=root.getBoundingClientRect();root.scrollTop+=b.top-m.top+q.y*b.height-root.clientHeight*.35}
    else surf.scrollIntoView({block:'center'});
    return true;
  }
  const listen=(target,name,fn,options={})=>target.addEventListener(name,fn,{...options,signal:abort.signal});
  listen(document.fonts||window,'loadingdone',()=>{if(!v24Drag&&!resize18)v26ResetGeometry()});
  listen(window,'resize',()=>{if(!v24Drag&&!resize18)v26ResetGeometry()});
  listen(root,'pointerdown',e=>{
    const h=e.target.closest('.v18-handle');
    if(h&&edit18){e.preventDefault();const s=marks.get(edit18);resize18={id:s.id,k:h.dataset.handle18,orig:structuredClone(s.loc),x:e.clientX,y:e.clientY,pointer:e.pointerId};return}
    if(e.button!==0||r.crop||!e.target.closest('.pdf-surface')||e.target.closest('.crop-layer'))return;
    v24Clear();v26ResetGeometry();
    const a=v24Hit(e.clientX,e.clientY,null,true);
    if(!a&&!e.target.closest('.pdf-surface')?.querySelector('.textLayer')?.textContent.trim())return;
    e.preventDefault();getSelection()?.removeAllRanges();
    v24Drag={pointer:e.pointerId,a,x:e.clientX,y:e.clientY,moved:false,result:null};
  },{capture:true});
  listen(window,'pointermove',e=>{
  if(resize18&&e.pointerId===resize18.pointer){
    const s=marks.get(resize18.id),k=resize18.k;if(!s)return;
    if((k==='start'||k==='end')&&resize18.orig.visual24){
      v24Resize(s,k,e);
      const m=root,b=m.getBoundingClientRect();
      if(e.clientY>b.bottom-25)m.scrollTop+=18;if(e.clientY<b.top+25)m.scrollTop-=18;
    }else if(k==='start'||k==='end'){
      const range=rangeFrom18(resize18.orig),caret=document.caretRangeFromPoint?.(e.clientX,e.clientY);
      if(range&&caret&&root.contains(caret.startContainer)&&caret?.startContainer.parentElement?.closest('.textLayer')){
        try{
          if(k==='start')range.setStart(caret.startContainer,caret.startOffset);
          else range.setEnd(caret.startContainer,caret.startOffset);
          if(!range.collapsed){const text=range.toString(),loc=locFrom18(range,text);if(loc){s.loc=loc;s.text=text}}
        }catch{}
      }
      const m=root,b=m.getBoundingClientRect();
      if(e.clientY>b.bottom-25)m.scrollTop+=18;if(e.clientY<b.top+25)m.scrollTop-=18;
    }else{
      const surf=r.slots.get(s.loc.page)?.querySelector('.pdf-surface'),q=resize18.orig.rect;if(!surf||!q)return;
      const b=surf.getBoundingClientRect(),dx=(e.clientX-resize18.x)/b.width,dy=(e.clientY-resize18.y)/b.height;
      let l=q.x,t=q.y,rr=q.x+q.w,bb=q.y+q.h;
      if(k.includes('w'))l=Math.max(0,Math.min(rr-.008,l+dx));
      if(k.includes('e'))rr=Math.min(1,Math.max(l+.008,rr+dx));
      if(k.includes('n'))t=Math.max(0,Math.min(bb-.008,t+dy));
      if(k.includes('s'))bb=Math.min(1,Math.max(t+.008,bb+dy));
      s.loc.rect={x:l,y:t,w:rr-l,h:bb-t};
    }
    paint18();return;
  }
  const d=v24Drag;
  if(d&&e.pointerId===d.pointer){
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<3)return;
    d.moved=true;e.preventDefault();e.stopImmediatePropagation();
    const m=root,b=m.getBoundingClientRect();
    if(e.clientY>b.bottom-22)m.scrollTop+=16;else if(e.clientY<b.top+22)m.scrollTop-=16;
    if(!d.a){d.a=v24Hit(d.x,d.y,null,true)||v24Hit(e.clientX,e.clientY,null,true);if(!d.a)return}
    let hit=v24Hit(e.clientX,e.clientY,d.a);
    if(!d.a.line.group.body){const free=v24Hit(e.clientX,e.clientY,null,true);const bridged=v26Bridge(d.a,free);if(bridged!==d.a){d.a=bridged;hit=v24Hit(e.clientX,e.clientY,d.a)}}
    const v=v24Build(d.a,hit);
    if(v){d.result=v;v24Preview(v)}
    else if(hit&&hit.m===d.a.m&&hit.p===d.a.p&&hit.off===d.a.off){d.result=null;v24Preview(null)}
    return;
  }

    if(!e.buttons&&root.contains(e.target)){
      const id=hits18(e)[0]?.id||null;
      if(id!==hover18){hover18=id;paint18()}
    }
  },{capture:true});
  listen(window,'pointerup',e=>{
    if(resize18&&e.pointerId===resize18.pointer){
      const s=marks.get(resize18.id);resize18=null;
      if(s?.excerptType==='image'){
        const c=r.slots.get(s.loc.page)?.querySelector('canvas'),q=s.loc.rect;
        if(c&&q){const o=document.createElement('canvas');o.width=Math.max(1,Math.round(c.width*q.w));o.height=Math.max(1,Math.round(c.height*q.h));o.getContext('2d').drawImage(c,c.width*q.x,c.height*q.y,c.width*q.w,c.height*q.h,0,0,o.width,o.height);s.image=o.toDataURL('image/png');if(s.content?.type==='image')s.content.image=s.image;}
      }
      if(s){if(s.content?.type==='text')s.content.text=s.text;onMarkChange(structuredClone(s))}return;
    }
    const d=v24Drag;if(!d||e.pointerId!==d.pointer)return;
    v24Drag=null;if(!d.moved)return;
    e.preventDefault();v24Click=performance.now();
    const v=d.a?v24Build(d.a,v24Hit(e.clientX,e.clientY,d.a))||d.result:d.result;
    if(!v){v24Clear();return}
    if(tool==='select'){v24Selected=v;emitSelection(v)}else v24Confirm(v);
  },{capture:true});
  listen(root,'click',e=>{
    if(performance.now()-v24Click<150){e.preventDefault();return}
    if(pending||v24Selected||r.crop||e.target.closest('.v18-handle'))return;
    const hits=hits18(e);if(hits.length){focus18=hits[0].id;paint18();onMarkFocus({mark:structuredClone(hits[0]),overlaps:hits.map(x=>x.id),anchor:selectionAnchor18(hits[0])})}
  });
  listen(window,'pointercancel',()=>{v24Drag=resize18=null;v24Clear()});
  listen(window,'blur',()=>{if(v24Drag){v24Drag=null;v24Clear()}});
  listen(root,'copy',e=>{if(v24Selected&&!e.target.closest?.('input,textarea,[contenteditable=true]')){e.preventDefault();e.clipboardData.setData('text/plain',v24Selected.text)}});
  listen(window,'keydown',e=>{if(e.key==='Escape'&&(v24Selected||pending||edit18)){cancel();endEdit()}});
  function destroy(){abort.abort();generation++;for(const d of r.slots.values()){d.pdf21Task?.cancel?.();d.remove()}r.slots.clear();style?.remove();root.classList.remove('pdf-interaction-root')}
  return {setDocument,renderPage,unmountPage,setTool,cancel,commit,registerMark,removeMark,updateMark,beginEdit,endEdit,reveal,destroy,
    getSelection:()=>v24Selected,getPending:()=>pending?structuredClone(pending):null,
    getMarks:()=>[...marks.values()].map(x=>structuredClone(x)),
    copySelection:()=>navigator.clipboard.writeText(v24Selected?.text||pending?.text||''),
    resetGeometry:v26ResetGeometry,hitTest:(x,y)=>v24Hit(x,y,null,true),buildSelection:v24Build,resolveAnchor:v24Resolve};
}
