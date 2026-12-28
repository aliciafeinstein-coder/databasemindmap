function readNoteLinesFromEditor(editorEl) {
  if (!editorEl) return [];
  return Array.from(editorEl.querySelectorAll('.note-line')).map(lineEl => {
    const bodyEl = lineEl.querySelector('[data-note-line-body]');
    const rawText = bodyEl ? cardTextValue(bodyEl) : '';
    const rawHtml = bodyEl ? cardInlineHTML(bodyEl) : '';
    return {
      type: lineEl.dataset.lineType || 'text',
      done: lineEl.dataset.done === '1',
      text: rawText.replace(/\r?\n/g, '\u2028'),
      html: rawHtml
    };
  });
}

function beginTitleEdit(id, isSub = false, point = null) {
  const pos = positions[id];
  if (pos) editingLockedWidth = { id, width: pos.width };
  setSelection([id], id);
  editingNodeId = id;
  editingSubtitle = Boolean(isSub);
  pendingEditPoint = point;
  render();
}

// Resolve the glyph runs, not the full width of a headline or note.
function hitsCardText(host,x,y,tight=false) {
  if (!host.textContent.trim()) return true;
  const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  for (let leaf=walker.nextNode(); leaf; leaf=walker.nextNode()) {
    if (!leaf.nodeValue.trim()) continue;
    range.selectNodeContents(leaf);
    for (const r of range.getClientRects()) {
      const pad=tight?4:10;
      if (r.width && x>=r.left-(tight?4:8) && x<=r.right+(tight?5:22) && y>=r.top-pad && y<=r.bottom+pad) return true;
    }
  }
  return false;
}

const CARD_TEXT_SELECTOR='.node-title,.node-subtitle,.note-line-body,[data-textbox-editor]';
// Hover changes the pickup level only. A click or a confirmed text sweep edits.
let pointerAim=null;
// Use a short displacement window for high-frequency devices. At 240 Hz
// one rounded pixel, or two samples batched into a frame, can look like a stop.
function approachSpeed(e,previous,now) {
  let p=previous;
  for(let i=approach.length-2;i>=0 && now-p.time<14;i--) {
    const earlier=approach[i];
    if(earlier.id!==e.pointerId || now-earlier.time>36) break;
    p=earlier;
  }
  return Math.hypot(e.clientX-p.x,e.clientY-p.y)/Math.max(5,now-p.time);
}
const GROUP_SHELL_SELECTOR='.card-container-block,.card-bullet-list,.card-textbox-block[data-textbox-id]';
const LEAF_GROUP_SELECTOR='.card-bullet-list,.card-textbox-block[data-textbox-id]';
function sampleAim(e,now=performance.now()) {
  const x=e.clientX,y=e.clientY;
  const host=e.target.closest(CARD_TEXT_SELECTOR);
  const row=e.target.closest('.card-inner-block');
  const list=row?.parentElement?.closest(GROUP_SHELL_SELECTOR) || null;
  // A row inside any group is a full-width target. Only text selection tests glyph rectangles.
  const direct=list ? true : !!host;
  const p=pointerAim;
  const recent=p && now-p.time<180;
  const speed=recent?approachSpeed(e,p,now):0;
  const same=recent && p.host===host && p.row===row && p.direct===direct;
  const settled=same && Math.hypot(x-p.ax,y-p.ay)<=4;
  const crossing=recent && list && list===p.list && row!==p.row && speed>.22;
  const sweepingUntil=crossing?now+115:(same?p.sweepingUntil:0);
  const braking=same && p.speed>.30 && speed<p.speed*.42 && speed<.16;
  const fine=same && speed<.105 && now-p.entered>=45;
  const stoppedOnRow=braking && approachTo(e,now)==='vertical';
  const aimed=direct && (stoppedOnRow || (settled && p.aimed) || (now>=sweepingUntil && (braking || fine)));
  const passing=!aimed && (speed>.55 || now<sweepingUntil);
  pointerAim={x,y,host,row,list,direct,speed,time:now,aimed,passing,sweepingUntil,
    ax:settled?p.ax:x,ay:settled?p.ay:y,entered:same?p.entered:now};
}
// Title text and the rest of its highlighted box must agree on drag ownership.
function titleMovesCard(card,block) {
  return block?.dataset.innerBlock==='head' && node(card.dataset.id)?.parent!=null &&
    !block.closest('.card-row-col,.card-container-block') &&
    !card.querySelector('[data-block-draggable="1"]:not([data-inner-block="head"])');
}
function cardTextIntent({focused,option,shift,touch,movable,onlyTitle}) {
  if (option && movable) return 'pickup';
  if (focused || shift || touch) return 'native';
  if (onlyTitle) return 'card';
  if (!movable) return 'native';
  return 'pickup';
}
function releaseCardEditor() {
  if (editingNodeId || editingNoteId) {
    const old=$('#nodes [data-edit-title], #nodes [data-edit-sub], #nodes [data-note-editor]');
    if (editingNodeId) commitInlineEdit(true,true);
    if (editingNoteId) commitNoteEdit(true,true);
    if (old) {
      old.closest('.node')?.classList.remove('is-editing-any');
      old.closest('.card-inner-block')?.classList.remove('is-editing-block');
      old.classList.remove('is-editing');
      for (const el of [old,...old.querySelectorAll('[data-note-line-body]')]) {
        for (const attr of ['contenteditable','data-edit-title','data-edit-sub','data-note-editor','data-note-line-body']) el.removeAttribute(attr);
      }
    }
  }
}

// Never replace the node under the mouse between pointerdown and native mousedown.
function activateCardText(host) {
  const card=host.closest('.node'), id=card.dataset.id;
  const isNote=host.closest('[data-note-box]');
  if (host.matches('[data-edit-title],[data-edit-sub],[data-note-line-body]')) return;
  clearPickupDepth();
  clearHoverUnder(false);
  releaseCardEditor();
  setSelection([id],id);
  updateSelectionClasses();
  if (host.matches('[data-textbox-editor]')) return;
  editingLockedWidth={id,width:positions[id].width};
  card.classList.add('is-editing-any');
  host.closest('.card-inner-block').classList.add('is-editing-block');
  if (isNote) {
    editingNoteId=id;
    isNote.dataset.noteEditor=id;
    isNote.classList.add('is-editing');
    for (const line of isNote.querySelectorAll('.note-line-body')) {
      line.dataset.noteLineBody='1';
      line.contentEditable='true';
      line.spellcheck=false;
    }
  } else {
    editingNodeId=id;
    editingSubtitle=host.classList.contains('node-subtitle');
    if (editingSubtitle && !node(id).subtitle) host.textContent='';
    host.dataset[editingSubtitle?'editSub':'editTitle']=id;
    host.classList.add('is-editing');
    host.contentEditable='true';
    host.spellcheck=false;
  }
}

function cardInlineHTML(el) {
  const raw=el.innerHTML.replace(/(^|<br\s*\/?>)<br\s*\/?>$/i,'$1');
  return sanitizeInlineHTML(raw.replace(/<br\s*\/?>|<div[^>]*>/gi,'\n'));
}
function cardTextValue(el) {
  const copy=el.cloneNode(true);
  if (copy.lastChild?.nodeName==='BR' && (!copy.lastChild.previousSibling || copy.lastChild.previousSibling.nodeName==='BR')) copy.lastChild.remove();
  copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
  return copy.textContent;
}
function cardRangePart(range) {
  const div=document.createElement('div');
  div.append(range.cloneContents());
  return {text:cardTextValue(div),html:cardInlineHTML(div)};
}
function splitCardRange(host) {
  const selection=window.getSelection();
  if (!selection.rangeCount) return null;
  const caret=selection.getRangeAt(0);
  if (!host.contains(caret.startContainer) || !host.contains(caret.endContainer)) return null;
  const left=document.createRange(),right=document.createRange();
  left.selectNodeContents(host); left.setEnd(caret.startContainer,caret.startOffset);
  right.selectNodeContents(host); right.setStart(caret.endContainer,caret.endOffset);
  return [cardRangePart(left),cardRangePart(right)];
}

function appendParagraph(n,key,part) {
  const block={...createCustomBlockObj('textbox'),paragraph:true,placeholder:'',lineType:part.type||'text',
    done:!!part.done,text:part.text,html:part.html||''};
  const order=effectiveBlockOrder(n);
  if (blockIndent(n,key)) (n.indents ||= {})[block.id]=blockIndent(n,key);
  const keyIdx=order.indexOf(key);
  order.splice(keyIdx>=0?keyIdx+1:order.length,0,block.id);
  n.blockOrder=order;
  const parent=n.blocks?.find(b=>b.kind==='container' && b.children.includes(key));
  const col=n.rows?.flatMap(r=>r.cols).find(c=>c.keys.includes(key));
  const keys=parent?.children || col?.keys;
  if (keys) keys.splice(keys.indexOf(key)+1,0,block.id);
  (n.blocks ||= []).push(block);
  return block;
}
function focusCardBlock(n,key,offset) {
  organizeBullets(n);
  editingNodeId=editingNoteId=editingLockedWidth=null;
  editingSubtitle=false;
  delete measuredHeights[n.id];
  hideTextSelectionToolbar();
  persist(); render();
  const card=Array.from($$('#nodes .node')).find(el=>el.dataset.id===n.id);
  const block=Array.from(card.querySelectorAll('[data-inner-block]')).find(el=>el.dataset.innerBlock===key);
  const host=block && Array.from(block.querySelectorAll('.node-title,.node-subtitle,[data-textbox-editor],.note-line-body')).at(-1);
  if (host) {activateCardText(host);setCaretOffset(host,offset);}
}

// The next uninterrupted Enter can turn a fresh body line into a child.
// Keep the pre-split snapshot so no empty paragraph is left in the parent.
let pendingChild=null;
function cardKeyAction(e) {
  if (e.isComposing || e.altKey || e.shiftKey) return '';
  if (e.metaKey || e.ctrlKey) {
    return e.key==='ArrowRight'?'indent':e.key==='ArrowLeft'?'outdent':'';
  }
  if (e.key==='Tab') return 'sibling';
  return e.key==='Enter'?'body':'';
}
function consumeBodyStart(n,key) {
  const pending=pendingChild;
  pendingChild=null;
  if (!pending || pending.id!==n.id || (pending.key && pending.key!==key)) return false;
  if (pending.snapshot) {
    if (history.at(-1)!==pending.snapshot) return false;
    const prior=pending.snapshot.nodes.find(item=>item.id===n.id);
    if (!prior) return false;
    history.pop();
    nodes[nodes.indexOf(n)]=prior;
    delete measuredHeights[n.id];
  }
  return true;
}
function createRelatedCard(id,action) {
  releaseCardEditor();
  clearHoverUnder(false);
  if (action==='child') addChild(id);
  else addSibling(id);
}
function enterBody(n,adjust=0) {
  releaseCardEditor();
  clearHoverUnder(false);
  const card=Array.from($$('#nodes .node')).find(el=>el.dataset.id===n.id);
  const editors=card?.querySelectorAll('.note-line-body,[data-textbox-editor]:not(.is-heading)');
  const last=editors?.[editors.length-1];
  if (last) {
    activateCardText(last);
    setCaretOffset(last,last.textContent.length);
    if (adjust) indentEditor(n,last,adjust);
  } else {
    beginNoteEdit(n.id);
    const field=Array.from($$('#nodes .node')).find(el=>el.dataset.id===n.id)?.querySelector('[data-note-line-body]');
    if (field && adjust) indentEditor(n,field,adjust);
  }
}
function indentEditor(n,host,delta) {
  const box=host.closest('[data-inner-block]');
  const depth=changeIndent(n,box.dataset.innerBlock,delta);
  box.style.paddingInlineStart=indentStyle(depth);
  persist();syncLiveEditingCard(box.closest('.node'));
}

function handleCardTextKey(e) {
  const host=e.target.closest('[data-textbox-editor],[data-note-line-body],[data-edit-title],[data-edit-sub]');
  if (!host || e.isComposing || e.altKey) return;
  const box=host.closest('[data-inner-block]'), key=box.dataset.innerBlock;
  const n=node(box.closest('.node').dataset.id);
  const block=n.blocks?.find(b=>b.id===key);
  const inTextBox=Boolean(block && ancestorTextBoxOf(n,key));
  const line=host.closest('.note-line');
  const type=line?.dataset.lineType || 'text';
  const take=()=>{e.preventDefault();e.stopImmediatePropagation();};
  const action=cardKeyAction(e);
  if (action && e.repeat && (action==='body'||action==='sibling')) {take();return;}
  if (action==='body' || action==='sibling') {
    const fresh=inTextBox && action==='body' ? false : consumeBodyStart(n,key);
    if (fresh || action==='sibling') {
      take();createRelatedCard(n.id,action==='sibling'?'sibling':'child');return;
    }
  }
  if (e.metaKey||e.ctrlKey) return;
  if (action==='indent'||action==='outdent') {
    take();
    const delta=action==='indent'?1:-1;
    if (key==='head') enterBody(n,delta);
    else indentEditor(n,host,delta);
    return;
  }
  if (!e.shiftKey && ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key) && isCaretCollapsed(host)) {
    const backwards=e.key==='ArrowUp'||e.key==='ArrowLeft';
    const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight';
    const pos=getCaretOffset(host);
    const end=host.textContent.length;
    const caret=window.getSelection().getRangeAt(0).getBoundingClientRect();
    const r=host.getBoundingClientRect();
    const onEdge=backwards ? pos===0 : pos===end;
    const edgeLine=caret.height && (backwards ? caret.top-r.top < caret.height : r.bottom-caret.bottom < caret.height);
    if (onEdge || (!horizontal && edgeLine)) {
      const sibling=backwards?box.previousElementSibling:box.nextElementSibling;
      const fields=sibling?.querySelectorAll('.node-title,.node-subtitle,.note-line-body,[data-textbox-editor]');
      const dest=fields?.[backwards?fields.length-1:0];
      const sameNote=backwards?line?.previousElementSibling:line?.nextElementSibling;
      if (dest && !sameNote && !sibling.querySelector('.card-container-block,.card-row-group')) {
        take();activateCardText(dest);
        setCaretOffset(dest,horizontal?(backwards?dest.textContent.length:0):Math.min(pos,dest.textContent.length));
        return;
      }
    }
  }
  if (e.key==='Backspace' && key==='subtitle' && isCaretCollapsed(host) && !getCaretOffset(host) && !cardTextValue(host).trim()) {
    take(); pushHistory();
    const prev=box.previousElementSibling;
    const prior=prev?.dataset.innerBlock;
    n.subtitle=''; delete n.subtitleHtml;
    detachBlockFromContainersAndRows(n,'subtitle');
    if (prior) {
      const dest=n.blocks?.find(b=>b.id===prior);
      const len=dest?.text?.length ?? (prior==='head'?n.title.length:contentToNoteLines(n.content).at(-1)?.text.length);
      focusCardBlock(n,prior,len||0);
    } else {
      commitInlineEdit(false);
    }
    return;
  }
  if (e.key==='Backspace' && block?.paragraph && isCaretCollapsed(host) && !getCaretOffset(host)) {
    if (type!=='text') {
      take(); pushHistory(); block.lineType='text';block.done=false;focusCardBlock(n,key,0);return;
    }
    const prev=box.previousElementSibling;
    const prior=prev?.dataset.innerBlock;
    if (prior && n.blocks.some(b=>b.id===prior && isListGroup(b)) && !host.textContent.trim()) {
      take();pushHistory();
      const last=n.blocks.find(b=>b.id===prior).children.at(-1);
      const length=n.blocks.find(b=>b.id===last)?.text?.length||0;
      detachBlockFromContainersAndRows(n,key);
      n.blocks=n.blocks.filter(b=>b.id!==key);
      n.blockOrder=effectiveBlockOrder(n).filter(k=>k!==key);
      focusCardBlock(n,last,length);
      return;
    }
    const dest=n.blocks.find(b=>b.id===prior);
    const length=dest?.text?.length ?? (prior==='head'?n.title.length:prior==='subtitle'?n.subtitle?.length:contentToNoteLines(n.content).at(-1)?.text.length);
    if (!prior || (!['head','subtitle','note'].includes(prior) && !['textbox','heading'].includes(dest?.kind))) return;
    take();pushHistory();
    const append=(obj,field,rich)=>{
      const t=obj[field]||'';
      obj[rich]=(obj[rich]||escapeHTML(t))+(block.html||escapeHTML(block.text));
      obj[field]=t+block.text;
    };
    if (dest) append(dest,'text','html');
    else if (prior==='note') {
      const lines=contentToNoteLines(n.content);
      const last=lines.at(-1);
      const html=lines.map((l,i)=>n.noteHtmlLines?.[i]||escapeHTML(l.text));
      html[html.length-1]+=block.html||escapeHTML(block.text);
      last.text+=block.text;
      n.content=noteLinesToContent(lines);n.noteHtmlLines=html;
    } else if (prior==='head') {
      append(n,'title','titleHtml');
      if (n.parent===null && activeMap()) activeMap().name=n.title;
    } else append(n,'subtitle','subtitleHtml');
    detachBlockFromContainersAndRows(n,key);
    n.blocks=n.blocks.filter(b=>b!==block);
    n.blockOrder=effectiveBlockOrder(n).filter(k=>k!==key);
    focusCardBlock(n,prior,length||0);return;
  }
  if (e.key!=='Enter') return;
  if (e.shiftKey) {
    take();
    if (!document.execCommand('insertLineBreak')) document.execCommand('insertText',false,'\n');
    return;
  }
  const parts=splitCardRange(host);
  if (!parts) return;
  take();
  const [left,right]=parts;
  if ((type==='bullet' || type==='check' || type==='number') && block && !host.textContent.trim()) {
    pushHistory();
    block.lineType='text';
    block.done=false;
    block.html=block.text='';
    focusCardBlock(n,key,0);
    return;
  }
  if (type!=='text' && !host.textContent.trim()) {
    convertNoteLineType(line,'text');host.dispatchEvent(new Event('input',{bubbles:true}));setCaretOffset(host,0);return;
  }
  const noteLines=key==='note'?readNoteLinesFromEditor(host.closest('[data-note-editor]')):null;
  const lineIndex=noteLines?Array.from(line.parentElement.children).indexOf(line):0;
  const extra=noteLines?.slice(lineIndex+1)||[];
  const snapshot={nodes:structuredClone(nodes),settings:structuredClone(settings)};
  // Undo the split without undoing typing that was still in the active native editor.
  const before=snapshot.nodes.find(item=>item.id===n.id);
  if (noteLines) {
    if (!before.content) before.blockOrder=noteAtEnd(before);
    before.content=noteLinesToContent(noteLines);
    before.noteHtmlLines=noteLines.map(l=>l.html||'');
  } else if (key==='head'||key==='subtitle') {
    const field=key==='head'?'title':'subtitle';
    before[field]=cardTextValue(host) || (field==='title'?before.title:'');
    before[field+'Html']=cardInlineHTML(host);
  }
  if (key==='head' || key==='subtitle') {
    const field=key==='head'?'title':'subtitle';
    // A title is required. At its start retain the title and open a blank body row.
    if (key==='head' && !left.text.trim()) {
      left.text=host.textContent.trim()||n.title;
      left.html=cardInlineHTML(host)||n.titleHtml||'';
      right.text=right.html='';
    }
    n[field]=left.text;
    n[field+'Html']=left.html;
    if (key==='head' && n.parent===null && activeMap()) activeMap().name=n.title;
  } else if (noteLines) {
    if (!n.content) n.blockOrder=noteAtEnd(n);
    const kept=noteLines.slice(0,lineIndex+1);
    Object.assign(kept.at(-1),left,{text:left.text.replace(/\n/g,'\u2028')});
    n.content=noteLinesToContent(kept);
    n.noteHtmlLines=kept.map(l=>l.html||'');
  } else if (block) Object.assign(block,left);
  else return;
  pushHistory(snapshot);
  right.type=type;
  const next=appendParagraph(n,key,right);
  let anchor=next.id;
  for (const tail of extra) anchor=appendParagraph(n,anchor,tail).id;
  focusCardBlock(n,next.id,0);
  if (!inTextBox && type==='text' && !right.text && !extra.length) pendingChild={id:n.id,key:next.id,snapshot};
}

function noteAtEnd(n) {
  return [...effectiveBlockOrder(n).filter(key => key !== 'note'), 'note'];
}

function beginNoteEdit(id, { point = null, seedChar = '', liveCardEl = null } = {}) {
  const pos = positions[id];
  if (pos) editingLockedWidth = { id, width: pos.width };
  if (liveCardEl) {
    const liveH = Math.ceil(liveCardEl.offsetHeight || 0);
    if (liveH > 0) measuredHeights[id] = liveH;
  }
  setSelection([id], id);
  editingNoteId = id;
  pendingEditPoint = point;
  pendingNoteSeedChar = seedChar || '';
  render();
}

function commitInlineEdit(save = true, keepDOM = false) {
  if (!editingNodeId) return;
  const target = node(editingNodeId);
  const input = editingSubtitle
    ? $(`[data-edit-sub="${editingNodeId}"]`)
    : $(`[data-edit-title="${editingNodeId}"]`);
  if (save && target && input) {
    const rawVal = input.isContentEditable ? cardTextValue(input) : input.value;
    const val = String(rawVal || '').trim();
    const rawHtml = input.isContentEditable ? cardInlineHTML(input).trim() : '';
    const hasRichTags = /<(b|strong|i|em|u|s|strike|mark|span)\b/i.test(rawHtml);
    if (editingSubtitle) {
      const nextSubHtml = hasRichTags ? rawHtml : '';
      if (val !== target.subtitle || nextSubHtml !== (target.subtitleHtml || '')) {
        pushHistory();
        target.subtitle = val;
        if (nextSubHtml) target.subtitleHtml = nextSubHtml;
        else delete target.subtitleHtml;
        if (!val) detachBlockFromContainersAndRows(target, 'subtitle');
        persist();
      }
    } else if (val) {
      const nextTitleHtml = hasRichTags ? rawHtml : '';
      if (val !== target.title || nextTitleHtml !== (target.titleHtml || '')) {
        pushHistory();
        target.title = val;
        if (nextTitleHtml) target.titleHtml = nextTitleHtml;
        else delete target.titleHtml;
        if (target.parent === null && activeMap()) {
          activeMap().name = val;
        }
        persist();
      }
    }
  }
  editingNodeId = null;
  editingSubtitle = false;
  editingLockedWidth = null;
  if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
  if (keepDOM) return;
  layout();
  render();
}

function commitNoteEdit(save = true, keepDOM = false) {
  if (!editingNoteId) return;
  const target = node(editingNoteId);
  const editor = $(`[data-note-editor="${editingNoteId}"]`) || $('[data-note-editor]');
  if (save && target && editor) {
    const rawLines = readNoteLinesFromEditor(editor);
    const nextContent = noteLinesToContent(rawLines);
    const parsedOut = contentToNoteLines(nextContent);
    const richRe = /<(b|strong|i|em|u|s|strike|mark|span)\b/i;
    const candidateHtml = rawLines
      .filter(l => l.text.trim() || l.type === 'check' || l.type === 'bullet')
      .map(l => (l.html && richRe.test(l.html)) ? l.html : '');
    const nextHtmlLines = (nextContent && candidateHtml.length === parsedOut.length && candidateHtml.some(Boolean))
      ? candidateHtml
      : null;
    const prevHtmlStr = JSON.stringify(target.noteHtmlLines || null);
    const nextHtmlStr = JSON.stringify(nextHtmlLines);
    if (JSON.stringify(nextContent) !== JSON.stringify(target.content) || nextHtmlStr !== prevHtmlStr) {
      pushHistory();
      if (!target.content && nextContent) {
        target.blockOrder = noteAtEnd(target);
        detachBlockFromContainersAndRows(target, 'note');
      }
      target.content = nextContent;
      if (nextHtmlLines) target.noteHtmlLines = nextHtmlLines;
      else delete target.noteHtmlLines;
      organizeBullets(target);
      persist();
    }
  }
  const finishedId = editingNoteId;
  editingNoteId = null;
  editingLockedWidth = null;
  if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
  if (finishedId && target && !target.content) {
    delete measuredHeights[finishedId];
  }
  if (keepDOM) return;
  layout();
  render();
}


// ---------- Interactive DOM Event Wiring (below test boundary) ----------
$('#nodes').addEventListener('dblclick', e => {
  const resizeHandle = e.target.closest('[data-resize]');
  if (resizeHandle) {
    e.stopPropagation();
    const card = resizeHandle.closest('.node');
    const target = card && node(card.dataset.id);
    if (target && target.style && (target.style.customWidth || target.style.customHeight)) {
      pushHistory();
      delete target.style.customWidth;
      delete target.style.customHeight;
      delete measuredHeights[target.id];
      layout();
      persist();
      render();
      toast('Reset card size to auto');
    }
    return;
  }
  if (e.target.closest('.note-checkbox, [data-mini-table], [data-edit-cap], [contenteditable=true]')) return;
  const dragAtt = e.target.closest('[data-drag-attachment]');
  if (dragAtt && !dragAtt.classList.contains('is-banner-head')) return;
  const subEl = e.target.closest('[data-subtitle-for]');
  if (subEl) {
    e.stopPropagation();
    commitNoteEdit(true);
    beginTitleEdit(subEl.dataset.subtitleFor, true, { x: e.clientX, y: e.clientY });
    return;
  }
  const noteBox = e.target.closest('[data-note-box]');
  if (noteBox) {
    e.stopPropagation();
    if (editingNoteId === noteBox.dataset.noteBox) return;
    commitInlineEdit(true);
    beginNoteEdit(noteBox.dataset.noteBox, { point: { x: e.clientX, y: e.clientY } });
    return;
  }
  const card = e.target.closest('.node');
  if (!card || e.target.closest('button, input, textarea')) return;
  e.stopPropagation();
  commitNoteEdit(true);
  beginTitleEdit(card.dataset.id, false, { x: e.clientX, y: e.clientY });
});

// Under-header note preview
let hoverUnderTimer = 0;
let hoverUnderLeaveTimer = 0;
let hoverUnderPendingCard = null;
let hoverUnderOpenCard = null;
let hoverUnderX = 0;
let hoverUnderY = 0;
let hoverLayoutAnimFrame = 0;

function cancelHoverLayoutAnim() {
  if (hoverLayoutAnimFrame && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(hoverLayoutAnimFrame);
  }
  hoverLayoutAnimFrame = 0;
}

function measureHoverExpandedHeight(cardEl) {
  if (!cardEl || !cardEl.isConnected) return 0;
  const id = cardEl.dataset.id;
  const target = node(id);
  const pos = positions[id];
  if (!target || !pos) return 0;
  const st = effectiveStyle(target);
  const prevMinH = cardEl.style.minHeight;
  const prevBox = cardEl.querySelector('.under-header-preview');
  const hadOpen = cardEl.classList.contains('show-under-preview');
  if (prevBox) prevBox.style.transition = 'none';
  cardEl.style.minHeight = st.customHeight ? `${st.customHeight}px` : '0px';
  cardEl.classList.add('show-under-preview');
  const expandedH = Math.ceil(cardEl.offsetHeight || pos.height);
  if (!hadOpen) cardEl.classList.remove('show-under-preview');
  cardEl.style.minHeight = prevMinH;
  void cardEl.offsetHeight;
  if (prevBox) prevBox.style.transition = '';
  return expandedH;
}

function animateHoverLayoutTransition(focusCardEl, durationMs = 210) {
  cancelHoverLayoutAnim();
  cancelBranchAnim(true);
  const focusId = focusCardEl && focusCardEl.dataset ? focusCardEl.dataset.id : null;
  const fromPos = {};
  for (const [id, p] of Object.entries(positions)) {
    fromPos[id] = renderedPositions[id] ? { ...renderedPositions[id] } : { ...p };
  }

  layout();
  const targetSnapshot = structuredClone(positions);
  const edgesEl = $('#edges');
  const elMap = {};
  $$('#nodes .node').forEach(el => {
    if (el.dataset && el.dataset.id) elMap[el.dataset.id] = el;
  });

  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focusNode = focusId ? node(focusId) : null;
  const focusSt = focusNode ? effectiveStyle(focusNode) : null;
  const focusIsSvg = focusSt ? usesSvgCard(focusSt) : false;

  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    for (const [id, to] of Object.entries(targetSnapshot)) {
      const el = elMap[id];
      if (el) {
        el.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
        el.style.minHeight = `${to.height}px`;
      }
    }
    if (focusCardEl && focusCardEl.isConnected && focusNode && targetSnapshot[focusId]) {
      const to = targetSnapshot[focusId];
      if (focusIsSvg) {
        const oldSvg = focusCardEl.querySelector('.node-shape-svg');
        if (oldSvg) oldSvg.outerHTML = cardShapeSVG(focusSt.shape, to.width, to.height, focusSt, focusNode.parent === null);
      }
      const foldEl = focusCardEl.querySelector('.fold-btn');
      if (foldEl) foldEl.setAttribute('style', foldPosStyleFor(to));
    }
    renderedPositions = structuredClone(targetSnapshot);
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(targetSnapshot);
    positionFloatBar();
    return;
  }

  for (const el of Object.values(elMap)) el.classList.add('is-dragging-raf');
  const t0 = performance.now();
  let lastSvgH = -1;

  function step(now) {
    const rawT = Math.min(1, Math.max(0, (now - t0) / durationMs));
    const ease = 1 - Math.pow(1 - rawT, 3.2);
    const framePos = {};

    for (const [id, to] of Object.entries(targetSnapshot)) {
      const fr = fromPos[id] || to;
      const ix = fr.x + (to.x - fr.x) * ease;
      const iy = fr.y + (to.y - fr.y) * ease;
      const iw = fr.width + (to.width - fr.width) * ease;
      const ih = fr.height + (to.height - fr.height) * ease;
      framePos[id] = { ...to, x: ix, y: iy, width: iw, height: ih };
      const el = elMap[id];
      if (el) {
        el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
        if (id === focusId) {
          el.style.minHeight = `${Math.round(ih)}px`;
        }
      }
    }

    if (focusCardEl && focusCardEl.isConnected && focusNode && framePos[focusId]) {
      const fp = framePos[focusId];
      const liveH = Math.max(Math.round(fp.height), Math.ceil(focusCardEl.offsetHeight || fp.height));
      if (liveH !== lastSvgH) {
        lastSvgH = liveH;
        if (focusIsSvg) {
          const oldSvg = focusCardEl.querySelector('.node-shape-svg');
          if (oldSvg) oldSvg.outerHTML = cardShapeSVG(focusSt.shape, fp.width, liveH, focusSt, focusNode.parent === null);
        }
        const foldEl = focusCardEl.querySelector('.fold-btn');
        if (foldEl) foldEl.setAttribute('style', foldPosStyleFor({ ...fp, height: liveH }));
      }
    }

    renderedPositions = framePos;
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(framePos);
    positionFloatBar();

    if (rawT < 1) {
      hoverLayoutAnimFrame = requestAnimationFrame(step);
    } else {
      hoverLayoutAnimFrame = 0;
      renderedPositions = structuredClone(targetSnapshot);
      for (const [id, to] of Object.entries(targetSnapshot)) {
        const el = elMap[id];
        if (el) {
          el.classList.remove('is-dragging-raf');
          el.style.minHeight = `${to.height}px`;
        }
      }
      if (focusCardEl && focusCardEl.isConnected && focusNode && targetSnapshot[focusId]) {
        const to = targetSnapshot[focusId];
        if (focusIsSvg) {
          const oldSvg = focusCardEl.querySelector('.node-shape-svg');
          if (oldSvg) oldSvg.outerHTML = cardShapeSVG(focusSt.shape, to.width, to.height, focusSt, focusNode.parent === null);
        }
        const foldEl = focusCardEl.querySelector('.fold-btn');
        if (foldEl) foldEl.setAttribute('style', foldPosStyleFor(to));
      }
      if (edgesEl) edgesEl.innerHTML = edgesMarkup(targetSnapshot);
      positionFloatBar();
    }
  }

  hoverLayoutAnimFrame = requestAnimationFrame(step);
}

function openHoverUnder(card) {
  if (!card || !card.isConnected) return;
  const id = card.dataset.id;
  if (!id || !node(id)) return;
  if (hoverUnderOpenCard && hoverUnderOpenCard !== card) {
    hoverUnderOpenCard.classList.remove('show-under-preview');
  }
  clearPickupDepth();
  const expandedH = measureHoverExpandedHeight(card);
  hoverUnderOpenCard = card;
  previewHoverHeights = expandedH > 0 ? { [id]: expandedH } : {};
  card.classList.add('show-under-preview');
  animateHoverLayoutTransition(card, 210);
}

function clearHoverUnder(animateClose = true) {
  if (hoverUnderTimer) { clearTimeout(hoverUnderTimer); hoverUnderTimer = 0; }
  if (hoverUnderLeaveTimer) { clearTimeout(hoverUnderLeaveTimer); hoverUnderLeaveTimer = 0; }
  hoverUnderPendingCard = null;
  if (hoverUnderOpenCard) {
    const closing = hoverUnderOpenCard;
    hoverUnderOpenCard = null;
    closing.classList.remove('show-under-preview');
    const hadHoverHeight = Object.keys(previewHoverHeights).length > 0;
    previewHoverHeights = {};
    if (animateClose && hadHoverHeight) {
      animateHoverLayoutTransition(closing, 210);
    } else if (!animateClose) {
      cancelHoverLayoutAnim();
    }
  } else {
    previewHoverHeights = {};
  }
}

// Group shells include standard containers, list groups (bullets/checklists),
// and text boxes. For drops, only compatible items enter another list/text box.
function shellsAt(target,includeList=true) {
  const path=[];
  const sel=includeList ? GROUP_SHELL_SELECTOR : '.card-container-block';
  for(let c=target?.closest(sel);c;c=c.parentElement?.closest(sel)) path.unshift(c);
  return path;
}
function resetDepth(state) {
  if(state.gap) cancelGap(state);
  if(state.timer) clearTimeout(state.timer);
  state.path=[];state.index=0;state.timer=0;state.refresh=null;
}
// Picking up a group needs a wider window than dropping an already lifted block.
function depthDelay(state,index,listGroup) {
  if(state!==pickupDepth) return index===0?275:225;
  const aim=pointerAim;
  const el=state.path[index];
  const list=listGroup
    ? (listGroup===true ? !!el?.querySelector(':scope > .card-bullet-list, :scope > .card-textbox-block[data-textbox-id]') : el===listGroup)
    : false;
  if(aim?.aimed) return list?360:290;
  if(aim?.passing) return list?560:440;
  return list?460:index===0?365:310;
}
function followDepth(state,path,x,y,refresh,listGroup=null) {
  const prev=state.path || [];
  let shared=0;
  while(shared<path.length && path[shared]===prev[shared]) shared++;
  // Siblings share the already-open portion of the path, even if a fast
  // pointer skipped every pixel of the gap between them.
  let index=Math.min(state.index||0,shared,Math.max(0,path.length-1));
  // A direct hit on a nested group's own title or empty space shortens the
  // path to [group]. Rejoin that same level on entering its children.
  if(state===pickupDepth && prev.length===1 && prev[0]===state.current)
    index=Math.max(index,path.indexOf(state.current));
  const moved=Math.hypot(x-state.x,y-state.y)>7;
  if(moved || shared!==prev.length || shared!==path.length) {
    if(state.timer) clearTimeout(state.timer);
    state.timer=0;
  }
  state.path=path;state.index=index;
  state.refresh=refresh;
  const delay=depthDelay(state,index,listGroup);
  if(state.timer && state.delay!==delay) {
    clearTimeout(state.timer);state.timer=0;
  } else if(!state.timer) state.started=performance.now();
  state.delay=delay;
  if(!state.timer && index+1<path.length) {
    state.x=x;state.y=y;
    state.timer=setTimeout(()=>{
      state.timer=0;
      if(!state.path[state.index+1]?.isConnected) return;
      state.index++;
      state.refresh();
    },Math.max(0,delay-(performance.now()-state.started)));
  }
  return path[index];
}
const pickupDepth={};
function cancelGap(state) {
  if(state.gap) clearTimeout(state.gap.timer);
  state.gap=null;
}
// Preserve the open depth through the space between siblings. A group header
// remains an explicit shortcut. A pause in a gap returns just one level.
function bridgePickupGap(hit,path,now=performance.now()) {
  const s=pickupDepth;
  const parent=path.length===1 && path[0];
  const depth=parent ? s.path?.indexOf(parent) : -1;
  const surface=hit.closest('.card-bullet-list, .card-textbox-body, .card-container-body');
  if(!surface || !(depth>=0 && depth<s.index) || hit.closest('.card-container-head')) {
    cancelGap(s);return false;
  }
  if(s.timer) {clearTimeout(s.timer);s.timer=0;}
  if(s.gap?.parent!==parent) {
    cancelGap(s);
    s.gap={parent,started:now};
  }
  const gap=s.gap;
  // Tiny corrections in a fast crossing should not collapse the open level.
  const speed=pointerAim?.speed||0;
  const wait=speed>.3?210:speed>.075?165:110;
  // Use the entry speed. A single slow sample on the way across cannot
  // shorten the deadline, and continuous tiny movements cannot postpone it.
  const due=gap.due ?? (gap.started+wait);
  if(gap.due!==due) {
    clearTimeout(gap.timer);gap.due=due;
    gap.timer=setTimeout(()=>{
      if(s.gap!==gap || !parent.isConnected || innerBlockDrag || dragState || libDragState) return;
      s.gap=null;s.path=s.path.slice(0,depth+1);s.index=depth;
      highlightPickup(parent);
    },Math.max(0,due-now));
  }
  return true;
}
function showPickupSurface(block) {
  const old=pickupDepth.surface;
  const card=block?.ownerDocument && block.closest('.node');
  if(old && (!card || old.parentElement!==card)) {
    old.removeAttribute('data-visible');
    old.removeAttribute('data-pressed');
    old.removeAttribute('data-held');
    pickupDepth.surface=null;
  }
  if(!card || !card.offsetWidth) return;
  const base=card.getBoundingClientRect(),scale=base.width/card.offsetWidth;
  if(!scale) return;
  const group=block.querySelector(':scope > .card-bullet-list, :scope > .card-container-block, :scope > .card-textbox-block[data-textbox-id]');
  const r=(group||block).getBoundingClientRect();
  const side=group?4:3,top=group?3:1;
  const x=(r.left-base.left)/scale-card.clientLeft-side;
  const y=(r.top-base.top)/scale-card.clientTop-top;
  const surface=card.querySelector(':scope > .pickup-surface') || document.createElement('div');
  if(!surface.parentNode) {
    surface.className='pickup-surface';
    surface.setAttribute('aria-hidden','true');
    card.appendChild(surface);
  }
  // Never animate a stripe across unrelated rows or columns.
  if(!surface.hasAttribute('data-visible') ||
      Math.abs(y-pickupDepth.lastY)>Math.max(66,r.height/scale+16) ||
      Math.abs(x-pickupDepth.lastX)>48) surface.removeAttribute('data-visible');
  surface.toggleAttribute('data-group',!!group);
  surface.style.width=(r.width/scale+2*side)+'px';
  surface.style.height=(r.height/scale+2*top)+'px';
  surface.style.transform='translate3d('+x+'px,'+y+'px,0)';
  if(!surface.hasAttribute('data-visible')) void surface.offsetWidth;
  surface.setAttribute('data-visible','');
  pickupDepth.surface=surface;
  pickupDepth.lastX=x;pickupDepth.lastY=y;
}
function pinPickup(st) {
  if(!st.blockEl.ownerDocument) return;
  highlightPickup(st.blockEl);
  const surface=pickupDepth.surface;
  if(!surface) return;
  surface.setAttribute('data-pressed','');
  st.holdTimer=setTimeout(()=>{
    if(innerBlockDrag!==st || st.active || st.selecting || !surface.isConnected) return;
    st.sweep=null;
    surface.setAttribute('data-held','');
    document.body.classList.add('block-held');
  },HOLD_MS);
}
function releasePickup(st) {
  clearTimeout(st.holdTimer);
  document.body.classList.remove('block-held');
  clearPickupDepth();
}

function highlightPickup(block) {
  if(pickupDepth.current===block) return;
  if(pickupDepth.current) delete pickupDepth.current.dataset.pickupDepth;
  pickupDepth.current=block;
  if(block) block.dataset.pickupDepth='1';
  showPickupSurface(block);
}
function clearPickupDepth() {
  resetDepth(pickupDepth);
  highlightPickup(null);
}
function pickupPath(hit,x,y) {
  const leaf=hit.closest('.card-inner-block');
  if(!leaf) return [];
  const shells=shellsAt(hit);
  if(!shells.length) return [];
  const path=shells.map(shell=>shell.parentElement);
  // Keep the complete path for any point in a row, including indents,
  // wrapped line endings and empty text. Only true gaps hit the wrapper.
  // A group's own header or padding is a direct route back to that group.
  if(path.at(-1)===leaf) return [leaf];
  return [...path,leaf];
}
function trackPickup(e) {
  const hit=e.target;
  const path=pickupPath(hit,e.clientX,e.clientY);
  if(hit.closest('.note-bullet-dot') && !e.shiftKey) {
    resetDepth(pickupDepth);
    pickupDepth.path=path;pickupDepth.index=Math.max(0,path.length-1);
    highlightPickup(hit.closest('.card-inner-block'));
    return true;
  }
  if(e.altKey || e.shiftKey || e.pointerType==='touch' ||
     hit.closest('button,input,textarea,.note-bullet-dot,.note-checkbox,[data-media-resize],.is-table-entered') ||
     hit.closest('[contenteditable=true]')===document.activeElement) {
    clearPickupDepth();return false;
  }
  if(bridgePickupGap(hit,path)) return true;
  if(!path.length) {
    resetDepth(pickupDepth);
    const plain=hit.closest('.card-inner-block[data-block-draggable="1"]');
    highlightPickup(plain && !titleMovesCard(hit.closest('.node'),plain) ? plain : null);
    return false;
  }
  // Keep the highlight at the same depth when passing over adjacent rows.
  const block=followDepth(pickupDepth,path,e.clientX,e.clientY,()=>{
    if(!hit.isConnected || innerBlockDrag || dragState || libDragState) return;
    trackPickup(e);
  },Boolean(hit.closest(LEAF_GROUP_SELECTOR)));
  highlightPickup(block);
}
function armNestedPickup(e) {
  if(spaceHeld || e.button!==0 || e.altKey || e.shiftKey || e.metaKey || e.ctrlKey ||
    e.pointerType==='touch' || e.target.closest('button,input,textarea,.note-bullet-dot,.note-checkbox,[data-table-dragbar]')) return false;
  const path=pickupPath(e.target,e.clientX,e.clientY);
  if(!path.length) return false;
  const edit=e.target.closest('[contenteditable=true]');
  if(edit && edit===document.activeElement) return false;
  const leaf=path.at(-1);
  // If pressed in transit, honour the highlight still visible to the user.
  const inTransit=pickupDepth.gap?.parent===path[0] && pickupDepth.current?.isConnected;
  const chosen=inTransit || path.includes(pickupDepth.current)?pickupDepth.current:path[0];
  const label=e.target.closest('[data-container-title]');
  const text=e.target.closest(CARD_TEXT_SELECTOR);
  const clickTextHost=!text ? e.target.closest('[data-paragraph]')?.querySelector('[data-textbox-editor]') : null;
  const textboxBody=!text && !clickTextHost ? e.target.closest('.card-textbox-body') : null;
  // The normal leaf handler knows how to edit text and operate widgets.
  if(chosen===leaf && chosen===e.target.closest('.card-inner-block') &&
     (text || e.target.closest('.card-widget-footer,.card-mini-table-wrap') || e.target.matches('.card-bullet-list'))) return false;
  const card=chosen.closest('.node');
  if(!armInnerBlockDrag(e,card,chosen,node(card.dataset.id),{textHost:text,clickTextHost,textboxBody})) return false;
  innerBlockDrag.label=label;
  resetDepth(pickupDepth);
  e.preventDefault();
  return true;
}

function canMoveCardText(host) {
  return !!host.closest('.card-inner-block[data-block-draggable="1"]');
}
window.addEventListener('keydown',e=>{
  if (e.key==='Alt') {clearPickupDepth();document.body.classList.add('option-pickup');}
},true);
window.addEventListener('keyup',e=>{
  if (e.key==='Alt') document.body.classList.remove('option-pickup');
},true);
window.addEventListener('blur',()=>{pointerAim=null;clearPickupDepth();document.body.classList.remove('option-pickup');});

$('#nodes').addEventListener('pointermove', e => {
  if (innerBlockDrag && !innerBlockDrag.active) return;
  if (e.buttons || innerBlockDrag || attachmentDrag || libDragState || tableCtrl.gesture ||
      dragState || resizeState || marqueeDrag || panDrag) {
    clearHoverUnder();
    clearPickupDepth();
    return;
  }
  sampleAim(e);
  trackPickup(e);
  if (editingNodeId || editingNoteId || document.activeElement?.matches('[data-textbox-editor]')) {
    clearHoverUnder();
    return;
  }

  const card = e.target.closest('.node');
  const overControl = Boolean(e.target.closest('.resize-handle, .fold-btn, .node-quick-add, .note-checkbox, .card-progress-bar, .card-progress-ring, .card-rating-dot, [data-drag-attachment], [data-table-resizer], .mini-tbl-btn, input, textarea'));

  // Keep already-open preview rock-steady while pointer stays inside (or within a 14px vertical grace strip of) that card
  if (hoverUnderOpenCard) {
    let insideOpen = card === hoverUnderOpenCard && !overControl && !hoverUnderOpenCard.classList.contains('is-editing-any');
    if (!insideOpen && !overControl && hoverUnderOpenCard.isConnected && !hoverUnderOpenCard.classList.contains('is-editing-any')) {
      const r = hoverUnderOpenCard.getBoundingClientRect();
      if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 14) {
        insideOpen = true;
      }
    }
    if (insideOpen) {
      if (hoverUnderLeaveTimer) { clearTimeout(hoverUnderLeaveTimer); hoverUnderLeaveTimer = 0; }
      return;
    }
    if (!hoverUnderLeaveTimer) {
      const closingCard = hoverUnderOpenCard;
      hoverUnderLeaveTimer = setTimeout(() => {
        hoverUnderLeaveTimer = 0;
        if (hoverUnderOpenCard === closingCard) {
          clearHoverUnder(true);
        }
      }, 150);
    }
  }

  // Allow resting below the header OR below/beside a 5-dot / progress widget to reveal "Write below…"
  let inUnderZone = false;
  if (card && !overControl && !e.target.closest('.card-inner-block, .card-row-group') && !card.querySelector('[data-note-box]') && !card.classList.contains('is-editing-any') && card.querySelector('.under-header-preview')) {
    const rect = card.getBoundingClientRect();
    const head = card.querySelector('.node-head');
    const headBottom = head ? head.getBoundingClientRect().bottom : (rect.top + rect.height * 0.55);
    const hasWidget = Boolean(card.querySelector('.card-widget-footer'));
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const footer = card.querySelector('.card-widget-footer');
    const threshold = hasWidget ? 0.52 : 0.64;
    if (footer && e.clientY >= footer.getBoundingClientRect().bottom - 3) inUnderZone = true;
    if (e.target.closest('.under-header-preview') || (e.clientY >= headBottom - 2 && relY >= threshold)) {
      inUnderZone = true;
    }
  }

  if (!inUnderZone || hoverUnderOpenCard === card) {
    if (hoverUnderTimer) { clearTimeout(hoverUnderTimer); hoverUnderTimer = 0; }
    hoverUnderPendingCard = null;
    return;
  }

  // Require settled stillness (340ms with widgets, 400ms plain) — fast pointer sweeps never trigger jitter
  const moved = Math.hypot(e.clientX - hoverUnderX, e.clientY - hoverUnderY);
  if (hoverUnderPendingCard !== card || moved > 5) {
    if (hoverUnderTimer) { clearTimeout(hoverUnderTimer); hoverUnderTimer = 0; }
    hoverUnderPendingCard = card;
    hoverUnderX = e.clientX;
    hoverUnderY = e.clientY;
    const delayMs = card.querySelector('.card-widget-footer') ? 185 : 390;
    hoverUnderTimer = setTimeout(() => {
      hoverUnderTimer = 0;
      if (hoverUnderPendingCard === card && !editingNodeId && !editingNoteId && !(dragState && dragState.active) && !resizeState) {
        openHoverUnder(card);
      }
    }, delayMs);
  }
});

$('#nodes').addEventListener('pointerleave', () => {
  pointerAim=null;
  if(innerBlockDrag && !innerBlockDrag.active) return;
  clearHoverUnder(true);
  clearPickupDepth();
});

// Rich inline note editing helpers (caret offsets, live-on-Space list conversion, live height sync)
function getCaretOffset(el) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return (el.textContent || '').length;
  const range = sel.getRangeAt(0);
  if (!el.contains(range.startContainer)) return (el.textContent || '').length;
  const pre = range.cloneRange();
  pre.selectNodeContents(el);
  pre.setEnd(range.startContainer, range.startOffset);
  return pre.toString().length;
}

function isCaretCollapsed(el) {
  const sel = window.getSelection();
  return Boolean(sel && sel.rangeCount && sel.isCollapsed && el.contains(sel.getRangeAt(0).startContainer));
}

function setCaretOffset(el, offset) {
  if (!el) return;
  el.focus();
  const textLen = (el.textContent || '').length;
  const target = Math.max(0, Math.min(offset, textLen));
  const range = document.createRange();
  const sel = window.getSelection();
  if (!el.firstChild) {
    range.setStart(el, 0);
    range.collapse(true);
  } else {
    let remaining = target;
    let placed = false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let nodeCur = walker.nextNode();
    while (nodeCur) {
      const len = nodeCur.nodeValue.length;
      if (remaining <= len) {
        range.setStart(nodeCur, remaining);
        range.collapse(true);
        placed = true;
        break;
      }
      remaining -= len;
      nodeCur = walker.nextNode();
    }
    if (!placed) {
      range.selectNodeContents(el);
      range.collapse(false);
    }
  }
  sel.removeAllRanges();
  sel.addRange(range);
}

function syncLineEmptyState(bodyEl) {
  if (!bodyEl) return;
  const text = String(bodyEl.textContent || '');
  if (!text && bodyEl.innerHTML && !bodyEl.querySelector('br')) bodyEl.textContent = '';
  const editor = bodyEl.closest('[data-note-editor]');
  const lines = editor ? editor.querySelectorAll('.note-line') : [];
  const lineEl = bodyEl.closest('.note-line');
  const showPh = Boolean(lines.length === 1 && lineEl && lineEl.dataset.lineType === 'text' && !text);
  bodyEl.classList.toggle('is-empty', showPh);
  if (showPh) bodyEl.setAttribute('data-placeholder', 'Write below…');
  else bodyEl.removeAttribute('data-placeholder');
}

function createNoteLineEl(nodeId, type, text = '', done = false) {
  const cleanType = type === 'check' || type === 'bullet' ? type : 'text';
  const div = document.createElement('div');
  div.className = `note-line note-line-${cleanType}`;
  div.dataset.lineType = cleanType;
  if (cleanType === 'check') div.dataset.done = done ? '1' : '0';
  if (cleanType === 'check') {
    const eff = effectiveStyle(node(nodeId));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-checkbox';
    btn.setAttribute('contenteditable', 'false');
    btn.setAttribute('tabindex', '-1');
    btn.dataset.checkNode = nodeId;
    btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Toggle item');
    btn.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, done, eff.checkColor);
    div.appendChild(btn);
  } else if (cleanType === 'bullet') {
    const dot = document.createElement('span');
    dot.className = 'note-bullet-dot';
    dot.setAttribute('contenteditable', 'false');
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = '•';
    div.appendChild(dot);
  }
  const body = document.createElement('span');
  body.className = 'note-line-body';
  body.setAttribute('contenteditable', 'true');
  body.setAttribute('spellcheck', 'false');
  body.dataset.noteLineBody = '1';
  body.textContent = text;
  div.appendChild(body);
  return div;
}

function convertNoteLineType(lineEl, newType, done = false) {
  if (!lineEl) return;
  const editor = lineEl.closest('[data-note-editor]');
  const nodeId = editor ? editor.dataset.noteEditor : lineEl.closest('.node')?.dataset.id;
  const body = lineEl.querySelector('[data-note-line-body], [data-textbox-editor]');
  lineEl.querySelectorAll('.note-checkbox, .note-bullet-dot').forEach(el => el.remove());
  lineEl.className = `note-line note-line-${newType}`;
  lineEl.dataset.lineType = newType;
  if (newType === 'check') {
    const eff = effectiveStyle(node(nodeId));
    lineEl.dataset.done = done ? '1' : '0';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-checkbox';
    btn.setAttribute('contenteditable', 'false');
    btn.setAttribute('tabindex', '-1');
    btn.dataset.checkNode = nodeId;
    btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Toggle item');
    btn.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, done, eff.checkColor);
    lineEl.insertBefore(btn, body);
  } else {
    delete lineEl.dataset.done;
    if (newType === 'bullet') {
      const dot = document.createElement('span');
      dot.className = 'note-bullet-dot';
      dot.setAttribute('contenteditable', 'false');
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = '•';
      lineEl.insertBefore(dot, body);
    }
  }
  if (body) syncLineEmptyState(body);
}

function syncLiveEditingCard(cardEl) {
  if (!cardEl || !cardEl.dataset.id) return;
  const id = cardEl.dataset.id;
  const target = node(id);
  const pos = positions[id];
  if (!target || !pos) return;
  const st = effectiveStyle(target);
  const floorH = st.customHeight ? st.customHeight : 0;
  cardEl.style.minHeight = floorH ? `${floorH}px` : '0px';
  const actualH = Math.ceil(cardEl.offsetHeight || 0);
  if (actualH > 0 && Math.abs(actualH - pos.height) > 1) {
    cancelBranchAnim(true);
    measuredHeights[id] = actualH;
    layout();
    renderedPositions = structuredClone(positions);
    const edgesEl = $('#edges');
    if (edgesEl) edgesEl.innerHTML = edgesMarkup();
    $$('#nodes .node').forEach(el => {
      const nid = el.dataset.id;
      const p = positions[nid];
      if (!p) return;
      el.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
      el.style.minHeight = `${p.height}px`;
      if (nid === id) {
        if (usesSvgCard(st)) {
          const oldSvg = el.querySelector('.node-shape-svg');
          if (oldSvg) {
            oldSvg.outerHTML = cardShapeSVG(st.shape, p.width, p.height, st, target.parent === null);
          }
        }
        const foldEl = el.querySelector('.fold-btn');
        if (foldEl) foldEl.setAttribute('style', foldPosStyleFor(p));
      }
    });
    positionFloatBar();
  } else {
    cardEl.style.minHeight = `${pos.height}px`;
  }
}

$('#nodes').addEventListener('mousedown', e => {
  // Prevent clicking a checkbox while editing from stealing focus / closing the editor
  if (e.target.closest('[data-note-editor] .note-checkbox')) {
    e.preventDefault();
  }
});

$('#nodes').addEventListener('input', e => {
  if (e.target.matches('[data-note-line-body], [data-paragraph] [data-textbox-editor]')) {
    const bodyEl = e.target;
    const lineEl = bodyEl.closest('.note-line');
    syncLineEmptyState(bodyEl);
    if (lineEl && lineEl.dataset.lineType === 'text') {
      const raw = String(bodyEl.textContent || '');
      const checkMatch = /^\[([\s\u00A0]*|[xX])\][\s\u00A0](.*)$/.exec(raw);
      const bulletMatch = /^[-*•][\s\u00A0](.*)$/.exec(raw);
      if (checkMatch) {
        const isDone = checkMatch[1].toLowerCase() === 'x';
        const rest = checkMatch[2] || '';
        const prevCaret = getCaretOffset(bodyEl);
        const prefixLen = raw.length - rest.length;
        convertNoteLineType(lineEl, 'check', isDone);
        bodyEl.textContent = rest;
        e.stopImmediatePropagation();
        startBulletAt(bodyEl, Math.max(0, prevCaret - prefixLen), 'check', isDone);
        return;
      } else if (bulletMatch) {
        const rest = bulletMatch[1] || '';
        const prevCaret = getCaretOffset(bodyEl);
        const prefixLen = raw.length - rest.length;
        convertNoteLineType(lineEl, 'bullet', false);
        bodyEl.textContent = rest;
        e.stopImmediatePropagation();
        startBulletAt(bodyEl, Math.max(0, prevCaret - prefixLen), 'bullet', false);
        return;
      }
    }
    syncLiveEditingCard(bodyEl.closest('.node'));
    return;
  }
  if (e.target.matches('[data-edit-title], [data-edit-sub]')) {
    syncLiveEditingCard(e.target.closest('.node'));
  }
});

$('#nodes').addEventListener('click', e => {
  const foldBtn = e.target.closest('[data-fold]');
  if (foldBtn) {
    e.stopPropagation();
    toggleFold(foldBtn.dataset.fold);
    return;
  }
  const quickChildBtn = e.target.closest('[data-quick-add-child]');
  if (quickChildBtn) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    addChild(quickChildBtn.dataset.quickAddChild);
    return;
  }
  const quickSibBtn = e.target.closest('[data-quick-add-sibling]');
  if (quickSibBtn) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    addSibling(quickSibBtn.dataset.quickAddSibling);
    return;
  }
  if (e.target.closest('[data-resize]')) {
    e.stopPropagation();
    return;
  }
  const cb = e.target.closest('.note-checkbox');
  if (cb) {
    e.stopPropagation();
    const paragraph = cb.closest('[data-paragraph]');
    if (paragraph) {
      const target = node(paragraph.closest('.node').dataset.id);
      const block = target?.blocks?.find(b=>b.id===paragraph.dataset.paragraph);
      if (block) { pushHistory(); block.done=!block.done; persist(); render(); }
      return;
    }
    const lineEl = cb.closest('.note-line');
    const editor = cb.closest('[data-note-editor]');
    if (editor && lineEl) {
      const nextDone = lineEl.dataset.done !== '1';
      lineEl.dataset.done = nextDone ? '1' : '0';
      cb.setAttribute('aria-pressed', nextDone ? 'true' : 'false');
      const eff = effectiveStyle(node(editor.dataset.noteEditor));
      cb.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, nextDone, eff.checkColor);
      return;
    }
    const nodeId = cb.dataset.checkNode;
    const idx = Number(cb.dataset.checkIdx);
    const target = node(nodeId);
    if (target && target.content) {
      const lines = contentToNoteLines(target.content);
      if (lines[idx] && lines[idx].type === 'check') {
        pushHistory();
        lines[idx].done = !lines[idx].done;
        target.content = noteLinesToContent(lines);
        persist();
        render();
      }
    }
    return;
  }
  const progressTrack = e.target.closest('[data-progress-track]');
  if (progressTrack) {
    e.stopPropagation();
    const target = widgetForControl(progressTrack,progressTrack.dataset.progressTrack);
    if (target) {
      const r = progressTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const nextPct = Math.round(ratio * 20) * 5;
      pushHistory();
      target.style = { ...(target.style || {}), progressVal: nextPct };
      persist();
      render();
    }
    return;
  }
  const progressRing = e.target.closest('[data-progress-ring]');
  if (progressRing) {
    e.stopPropagation();
    const target = widgetForControl(progressRing,progressRing.dataset.progressRing);
    if (target) {
      const curPct = computeNodeProgress(target, effectiveStyle(target));
      const steps = [0, 25, 50, 75, 100];
      const nextPct = steps.find(v => v > curPct) ?? 0;
      pushHistory();
      target.style = { ...(target.style || {}), progressVal: nextPct };
      persist();
      render();
    }
    return;
  }
  const ratingBtn = e.target.closest('[data-rating-node]');
  if (ratingBtn) {
    e.stopPropagation();
    const target = widgetForControl(ratingBtn,ratingBtn.dataset.ratingNode);
    const val = Number(ratingBtn.dataset.ratingVal) || 0;
    if (target) {
      const cur = (target.style && typeof target.style.ratingVal === 'number') ? target.style.ratingVal : 0;
      pushHistory();
      target.style = { ...(target.style || {}), ratingVal: cur === val ? 0 : val };
      persist();
      render();
    }
    return;
  }
  const cwToggle = e.target.closest('[data-cw-toggle]');
  if (cwToggle) {
    e.stopPropagation();
    const target = node(cwToggle.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwToggle.dataset.cwBlk) : null;
    if (target && blk) {
      const mode = cwToggle.dataset.cwToggle;
      const val = Number(cwToggle.dataset.cwVal);
      pushHistory();
      if (mode === 'day') {
        const arr = Array.isArray(blk.doneDays) ? [...blk.doneDays] : [];
        const idx = arr.indexOf(val);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(val);
        blk.doneDays = arr;
      } else if (mode === 'cup') {
        const mIdx = Number(cwToggle.dataset.cwMeal);
        if (Array.isArray(blk.meals) && blk.meals[mIdx]) {
          blk.meals[mIdx].cups = blk.meals[mIdx].cups === val ? val - 1 : val;
        }
      } else if (mode === 'star') {
        blk.ratingVal = blk.ratingVal === val ? 0 : val;
      } else if (mode === 'cat') {
        const arr = Array.isArray(blk.selectedCats) ? [...blk.selectedCats] : [];
        const idx = arr.indexOf(val);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(val);
        blk.selectedCats = arr;
      }
      persist();
      render();
    }
    return;
  }
  const footerCard = e.target.closest('.node');
  const footer = footerCard?.querySelector('.card-widget-footer');
  const belowWidget = footer && e.clientY >= footer.getBoundingClientRect().bottom - 2 &&
    !e.target.closest('.card-inner-block, .card-row-group, button, [data-drag-attachment], [contenteditable]');
  const quickNote = e.target.closest('[data-quick-note]') ||
    (belowWidget && footerCard.querySelector('[data-quick-note]'));
  if (quickNote) {
    e.stopPropagation();
    const hostCard = quickNote.closest('.node');
    const id = quickNote.dataset.quickNote;
    const targetH = previewHoverHeights[id] || Math.ceil(hostCard?.offsetHeight || 0);
    clearPickupDepth();
    clearHoverUnder(false);
    commitInlineEdit(true);
    if (targetH > 0) measuredHeights[id] = targetH;
    beginNoteEdit(id);
    return;
  }
  if (e.target.closest('input, textarea, [contenteditable="true"], [data-note-editor], [data-tbl-act], [data-table-resizer], [data-edit-cap]')) return;
  const clickedAtt = e.target.closest('[data-drag-attachment]');
  if (clickedAtt && !clickedAtt.classList.contains('is-banner-head')) return;

  const hoverReady = e.target.closest('.node-title,.node-subtitle,.note-line-body');
  const card = e.target.closest('.node');
  if (hoverReady && card && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
    e.stopPropagation();
    const id = card.dataset.id;
    clearPickupDepth();
    clearHoverUnder();
    activateCardText(hoverReady);
    placeCaretAtPoint(hoverReady,e.clientX,e.clientY);
    return;
  }

  if (card) {
    const id = card.dataset.id;
    const hadEdit = Boolean(editingNodeId && editingNodeId !== id) || Boolean(editingNoteId && editingNoteId !== id);
    if (editingNodeId && editingNodeId !== id) commitInlineEdit(true);
    if (editingNoteId && editingNoteId !== id) commitNoteEdit(true);
    if (e.shiftKey) {
      const next = new Set(activeSelectedIds());
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setSelection(next, next.has(id) ? id : null);
    } else {
      setSelection([id], id);
    }
    if (hadEdit) {
      render();
    } else {
      updateSelectionClasses();
    }
  }
});

$('#nodes').addEventListener('paste', e => {
  const item=e.target.closest('[data-textbox-editor]');
  if (item) {
    const lines=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
    const parts=splitCardRange(item);
    const listEl=item.closest('.card-bullet-list');
    const inTb=!!item.closest('.card-textbox-body');
    const fromBullets=lines.every(text=>/^\s*[-*•]\s+/.test(text)) && !item.textContent.trim();
    const fromChecks=lines.every(text=>/^\s*\[([\s\u00A0]*|[xX])\]\s+/.test(text)) && !item.textContent.trim();
    if (parts && (((listEl || inTb) && lines.length>1) || fromBullets || fromChecks)) {
      e.preventDefault();
      const n=node(item.dataset.textboxNode);
      const block=n.blocks.find(b=>b.id===item.dataset.textboxEditor);
      const targetType=listEl ? (listEl.dataset.listKind||'bullet') : (fromChecks ? 'check' : (fromBullets ? 'bullet' : 'text'));
      pushHistory();
      if (!listEl && (fromBullets || fromChecks)) Object.assign(block,{paragraph:true,lineType:targetType,kind:'textbox',done:false});
      const result=pasteBulletRows(n,block,parts,lines,targetType);
      focusCardBlock(n,result.id,result.offset);
      return;
    }
  }
  if (e.target.matches('[data-note-line-body]')) {
    e.preventDefault();
    const raw = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    const pastedLines = raw.replace(/\r\n/g, '\n').split('\n');
    const bodyEl = e.target;
    const lineEl = bodyEl.closest('.note-line');
    const editor = bodyEl.closest('[data-note-editor]');
    if (!lineEl || !editor) return;
    if (pastedLines.length === 1 && !(/^[-*•]\s+/.test(pastedLines[0]) && !bodyEl.textContent) && !(/^\[([\s\u00A0]*|[xX])\]\s+/.test(pastedLines[0]) && !bodyEl.textContent)) {
      document.execCommand('insertText', false, pastedLines[0]);
      syncLineEmptyState(bodyEl);
      syncLiveEditingCard(bodyEl.closest('.node'));
      return;
    }
    const curText = String(bodyEl.textContent || '');
    const caret = getCaretOffset(bodyEl);
    const before = curText.slice(0, caret);
    const after = curText.slice(caret);
    const first=parseNoteLine(pastedLines[0]);
    if (!before && (first.type==='bullet' || first.type==='check')) convertNoteLineType(lineEl,first.type,first.done);
    bodyEl.textContent = before + (!before && (first.type==='bullet' || first.type==='check')?first.text:pastedLines[0]);
    syncLineEmptyState(bodyEl);
    let anchor = lineEl;
    let lastBody = bodyEl;
    const nodeId = editor.dataset.noteEditor || '';
    for (let i = 1; i < pastedLines.length; i++) {
      const isLast = i === pastedLines.length - 1;
      const p = parseNoteLine(pastedLines[i]);
      const nextLine = createNoteLineEl(nodeId, p.type, p.text + (isLast ? after : ''), Boolean(p.done));
      anchor.after(nextLine);
      anchor = nextLine;
      lastBody = nextLine.querySelector('[data-note-line-body]');
    }
    if (lastBody && editor.querySelector('.note-line-bullet, .note-line-check')) {
      const target=node(nodeId);
      const rawLines=readNoteLinesFromEditor(editor);
      pushHistory();
      if (!target.content) target.blockOrder=noteAtEnd(target);
      const rows=expandBulletNote(target,rawLines,rawLines.map(l=>l.html));
      const idx=Array.from(editor.querySelectorAll('.note-line-body')).indexOf(lastBody);
      focusCardBlock(target,rows[idx].id,Math.max(0,lastBody.textContent.length-after.length));
      return;
    }
    if (lastBody) {
      const endOffset = (lastBody.textContent || '').length - after.length;
      setCaretOffset(lastBody, endOffset);
    }
    syncLiveEditingCard(editor.closest('.node'));
    return;
  }
  if (e.target.matches('[contenteditable="true"]')) {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r?\n/g, ' ');
    document.execCommand('insertText', false, text);
  }
});

for (const event of ['pointerdown','beforeinput','input','compositionstart','blur']) {
  window.addEventListener(event,()=>{pendingChild=null;},event!=='blur');
}
window.addEventListener('keydown',e=>{
  if (!['body','sibling'].includes(cardKeyAction(e))) pendingChild=null;
},true);
$('#nodes').addEventListener('keydown', handleCardTextKey, true);
$('#nodes').addEventListener('focusout', e => {
  if (e.relatedTarget?.closest('#text-selection-toolbar, #sel-color-submenu, #check-submenu, #bullet-submenu, #number-submenu, #block-appear-submenu, #sel-more-menu, #text-menu, #card-text-menu, #card-align-submenu, [data-dd="text-menu"], [data-float="text"], #font-dropdown, #font-bookmark-popover, #font-browser-popup, #font-library-popup, #font-lib-ctx-menu')) return;
  if (typeof isAnyFontUIOpen === 'function' && isAnyFontUIOpen()) return;
  if (e.target.matches('[data-edit-title], [data-edit-sub]') && editingNodeId) {
    commitInlineEdit(true);
  } else if (e.target.matches('[data-note-line-body]') && editingNoteId) {
    const editor = e.target.closest('[data-note-editor]');
    if (editor && e.relatedTarget && editor.contains(e.relatedTarget)) return;
    commitNoteEdit(true);
  }
});

$('#nodes').addEventListener('keydown', e => {
  if (e.target.matches('[data-edit-title], [data-edit-sub]')) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInlineEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      commitInlineEdit(false);
    }
    e.stopPropagation();
    return;
  }
  if (e.target.matches('[data-note-line-body]')) {
    const bodyEl = e.target;
    const lineEl = bodyEl.closest('.note-line');
    const editor = bodyEl.closest('[data-note-editor]');
    const cardEl = bodyEl.closest('.node');
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      commitNoteEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      commitNoteEdit(false);
    } else if (e.key === 'Backspace' && lineEl && editor && isCaretCollapsed(bodyEl) && getCaretOffset(bodyEl) === 0) {
      const curType = lineEl.dataset.lineType || 'text';
      if (curType === 'check' || curType === 'bullet') {
        e.preventDefault();
        convertNoteLineType(lineEl, 'text', false);
        setCaretOffset(bodyEl, 0);
        syncLiveEditingCard(cardEl);
      } else if (lineEl.previousElementSibling && lineEl.previousElementSibling.classList.contains('note-line')) {
        e.preventDefault();
        const prevLine = lineEl.previousElementSibling;
        const prevBody = prevLine.querySelector('[data-note-line-body]');
        const prevText = prevBody ? String(prevBody.textContent || '') : '';
        const curText = String(bodyEl.textContent || '');
        const joinOffset = prevText.length;
        if (prevBody) {
          prevBody.textContent = prevText + curText;
        }
        lineEl.remove();
        if (prevBody) {
          syncLineEmptyState(prevBody);
          setCaretOffset(prevBody, joinOffset);
        }
        syncLiveEditingCard(cardEl);
      }
    } else if (e.key === 'ArrowUp' && lineEl && lineEl.previousElementSibling) {
      const prevBody = lineEl.previousElementSibling.querySelector('[data-note-line-body]');
      if (prevBody) {
        e.preventDefault();
        setCaretOffset(prevBody, Math.min(getCaretOffset(bodyEl), (prevBody.textContent || '').length));
      }
    } else if (e.key === 'ArrowDown' && lineEl && lineEl.nextElementSibling) {
      const nextBody = lineEl.nextElementSibling.querySelector('[data-note-line-body]');
      if (nextBody) {
        e.preventDefault();
        setCaretOffset(nextBody, Math.min(getCaretOffset(bodyEl), (nextBody.textContent || '').length));
      }
    }
    e.stopPropagation();
  }
});

let panDrag = null;
let spaceHeld = false;
let ghostEl = null;

function screenToWorld(clientX, clientY) {
  const rect = $('#viewport').getBoundingClientRect();
  return {
    x: (clientX - rect.left - pan.x) / pan.scale,
    y: (clientY - rect.top - pan.y) / pan.scale
  };
}

function hitTestDropTarget(worldX, worldY, dragInfo, forceDwell = false) {
  const isOrg = settings.layout === 'org';
  const padX = isOrg ? 34 : 28;
  const padY = isOrg ? 28 : 40;
  const dragOrig = node(dragInfo.id, dragInfo.originalNodes);
  if (!dragOrig || dragOrig.parent === null) return null;

  dragInfo.pendingChildTarget = null;

  let best = null;
  let bestDist = Infinity;

  // Pass 1: Direct pointer hit inside generous padded card bounds
  for (const [id, box] of Object.entries(dragInfo.initialPositions)) {
    if (id === dragInfo.id) continue;
    if (worldX < box.x - padX || worldX > box.x + box.width + padX || worldY < box.y - padY || worldY > box.y + box.height + padY) {
      continue;
    }
    const target = node(id, dragInfo.originalNodes);
    if (!target) continue;

    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    let dist = Math.hypot(worldX - cx, worldY - cy);
    if (dragInfo.previewTarget && dragInfo.previewTarget.id === id) dist -= 14;

    if (dist < bestDist) {
      bestDist = dist;
      best = { id, box, target };
    }
  }

  // Pass 2: Ghost-card proximity fallback (catches dropping cleanly underneath/beside a parent or grandparent card in open whitespace)
  if (!best && dragInfo.cardWidth && dragInfo.cardHeight && typeof pan === 'object' && pan.scale > 0) {
    const gw = dragInfo.cardWidth / pan.scale;
    const gh = dragInfo.cardHeight / pan.scale;
    const gx = worldX - (dragInfo.grabOffsetX || 0) / pan.scale;
    const gy = worldY - (dragInfo.grabOffsetY || 0) / pan.scale;
    const gcx = gx + gw / 2;
    const gcy = gy + gh / 2;
    const fPadX = isOrg ? 36 : 24;
    const fPadY = isOrg ? 24 : 44;

    for (const [id, box] of Object.entries(dragInfo.initialPositions)) {
      if (id === dragInfo.id) continue;
      const overlaps =
        gx <= box.x + box.width + fPadX &&
        gx + gw >= box.x - fPadX &&
        gy <= box.y + box.height + fPadY &&
        gy + gh >= box.y - fPadY;
      if (!overlaps) continue;
      const target = node(id, dragInfo.originalNodes);
      if (!target) continue;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      let dist = Math.hypot(gcx - cx, gcy - cy);
      if (dragInfo.previewTarget && dragInfo.previewTarget.id === id) dist -= 14;
      if (dist < bestDist) {
        bestDist = dist;
        best = { id, box, target };
      }
    }
  }

  if (!best) {
    dragInfo.hoverTargetId = null;
    dragInfo.hoverStartTime = 0;
    return null;
  }

  const { id, box, target } = best;
  const isDesc = isDescendantIn(dragInfo.originalNodes, id, dragInfo.id);
  const isAncestor = !isDesc && isDescendantIn(dragInfo.originalNodes, dragInfo.id, id);
  const isDirectParent = target.id === dragOrig.parent;
  const prefix = isDesc ? 'promote-' : '';
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

  if (dragInfo.hoverTargetId !== id) {
    dragInfo.hoverTargetId = id;
    dragInfo.hoverStartTime = now;
  }

  if (target.parent === null) return { id, mode: 'inside' };

  const relX = (worldX - box.x) / Math.max(1, box.width);
  const relY = (worldY - box.y) / Math.max(1, box.height);
  const axisRel = isOrg ? relX : relY;

  // Dragging a child card back onto its OWN direct parent: cleanly lift it out above or below its parent (never a dead no-op!)
  if (isDirectParent) {
    return { id, mode: axisRel < 0.5 ? 'before' : 'after' };
  }

  // Outer 22% edge/gap of a card always previews clean before/after reordering
  if (axisRel < 0.22) {
    dragInfo.hoverStartTime = now;
    return { id, mode: prefix + 'before' };
  }
  if (axisRel > 0.78) {
    dragInfo.hoverStartTime = now;
    return { id, mode: prefix + 'after' };
  }

  // Dragging from a child branch directly onto a grandparent/higher ancestor's body: reliably attach directly under that ancestor
  if (isAncestor) {
    const speed = forceDwell ? 0 : (dragInfo.speed || 0);
    const dwellMs = now - (dragInfo.hoverStartTime || now);
    if (forceDwell || speed < 320 || dwellMs >= 85) {
      return { id, mode: 'inside' };
    }
    dragInfo.pendingChildTarget = id;
    return { id, mode: axisRel < 0.5 ? 'before' : 'after' };
  }

  // Center 56% of a non-ancestor card: drag velocity governs swapping vs child preview.
  // Brisk dragging swaps siblings (or slides before/after non-siblings) without triggering child previews mid-flight.
  // Slowing down or pausing over a card engages child preview without the target card running away.
  const dwellMs = now - (dragInfo.hoverStartTime || now);
  const speed = forceDwell ? 0 : (dragInfo.speed || 0);
  const canSwap = !isDesc && target.parent === dragOrig.parent;
  const fastMode = canSwap ? 'swap' : (prefix + (axisRel < 0.5 ? 'before' : 'after'));
  const childMode = prefix + 'inside';
  const alreadyChildHere = Boolean(dragInfo.previewTarget && dragInfo.previewTarget.id === id && dragInfo.previewTarget.mode === childMode);

  // Stay latched on child preview unless the user accelerates sharply away
  if (alreadyChildHere && speed < 420) {
    return { id, mode: childMode };
  }

  // Fast sweep: swap/reorder smoothly; arm dwell timer in case pointer stops on this card
  if (speed >= 260) {
    dragInfo.pendingChildTarget = id;
    return { id, mode: fastMode };
  }

  // Slow / deliberate approach or dwell timer fired: engage child preview
  if (forceDwell || (speed < 145 && dwellMs >= 95) || (speed < 260 && dwellMs >= 210)) {
    return { id, mode: childMode };
  }

  // Brief settle-in window while slowing down over center: hold steady instead of swapping away
  dragInfo.pendingChildTarget = id;
  if (dragInfo.previewTarget && dragInfo.previewTarget.id === id) {
    return dragInfo.previewTarget;
  }
  return null;
}

function updateGhostTransform(clientX, clientY, dragInfo) {
  if (!ghostEl || !dragInfo) return;
  const dx = clientX - (dragInfo.lastX ?? clientX);
  dragInfo.lastX = clientX;
  const targetTilt = Math.max(-2.6, Math.min(2.6, dx * 0.24));
  dragInfo.tilt = (dragInfo.tilt || 0) * 0.72 + targetTilt * 0.28;
  const x = clientX - dragInfo.grabOffsetX;
  const y = clientY - dragInfo.grabOffsetY;
  dragInfo.ghostX = x;
  dragInfo.ghostY = y;
  ghostEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(1.035) rotate(${dragInfo.tilt.toFixed(2)}deg)`;
}

function syncLiveResizeDOM(resizedId) {
  const edgesEl = $('#edges');
  if (edgesEl) edgesEl.innerHTML = edgesMarkup(positions);
  $$('#nodes .node').forEach(el => {
    const id = el.dataset.id;
    const pos = positions[id];
    if (!pos) return;
    el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    if (id === resizedId) {
      const target = node(id);
      const st = effectiveStyle(target);
      el.style.width = `${pos.width}px`;
      el.style.minHeight = `${pos.height}px`;
      const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, usesSvgCard(st), target.parent === null);
      for (const [k, val] of Object.entries(shapeVars)) el.style.setProperty(k, val);
      if (usesSvgCard(st)) {
        const oldSvg = el.querySelector('.node-shape-svg');
        if (oldSvg) {
          oldSvg.outerHTML = cardShapeSVG(st.shape, pos.width, pos.height, st, target.parent === null);
        }
      }
      const foldEl = el.querySelector('.fold-btn');
      if (foldEl) {
        foldEl.setAttribute('style', foldPosStyleFor(pos));
      }
    }
  });
  if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
}

function armWholeCard(e,card,id) {
  releaseCardEditor();
  clearHoverUnder(false);
  const cardRect = card.getBoundingClientRect();
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  dragState = {
    id,
    startX: e.clientX,
    startY: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    lastMoveTime: now,
    speed: 0,
    hoverTargetId: null,
    hoverStartTime: 0,
    dwellTimer: 0,
    pendingChildTarget: null,
    lastWorldX: 0,
    lastWorldY: 0,
    tilt: 0,
    grabOffsetX: e.clientX - cardRect.left,
    grabOffsetY: e.clientY - cardRect.top,
    cardWidth: cardRect.width,
    cardHeight: cardRect.height,
    ghostX: cardRect.left,
    ghostY: cardRect.top,
    active: false,
    originalNodes: structuredClone(nodes),
    originalJSON: JSON.stringify(nodes),
    initialPositions: structuredClone(positions),
    previewKey: '',
    previewTarget: null
  };
}

// Sample across the gaps between cards too, so entering from the side is observable.
$('#viewport').addEventListener('pointermove',e=>recordApproach(e),{capture:true,passive:true});
$('#viewport').addEventListener('pointerleave',()=>{approach.length=0;});
window.addEventListener('pointerup',()=>{approach.length=0;},true);
window.addEventListener('pointercancel',()=>{approach.length=0;},true);
window.addEventListener('blur',()=>{approach.length=0;});
$('#viewport').addEventListener('pointerdown', e => {
  closeOverlays();
  if (e.button === 2 || innerBlockDrag) return;

  // Exit entered table if clicking outside it
  if (typeof exitEnteredTableIfOutside === 'function') {
    exitEnteredTableIfOutside(e.target);
  }

  // 1. Check card resize handles first
  const resizeHandle = e.target.closest('[data-resize]');
  if (resizeHandle) {
    const card = resizeHandle.closest('.node');
    const id = card && card.dataset.id;
    const target = node(id);
    const pos = id && positions[id];
    if (target && pos) {
      e.preventDefault();
      e.stopPropagation();
      clearPickupDepth();
      clearHoverUnder();
      if (editingNodeId) commitInlineEdit(true);
      if (editingNoteId) commitNoteEdit(true);
      setSelection([id], id);
      card.classList.add('is-resizing');
      resizeState = {
        id,
        dir: resizeHandle.dataset.resize,
        startX: e.clientX,
        startY: e.clientY,
        origW: pos.width,
        origH: pos.height,
        originalNodes: structuredClone(nodes),
        originalSettings: structuredClone(settings),
        changed: false
      };
      positionFloatBar();
      return;
    }
  }

  // 1b. Skip card drag when interacting with edge attachments, row dividers, media resizers, block controls, canvas quick-add handles, or an entered table's inner controls/cells
  if (e.target.closest('.node-quick-add, [data-drag-attachment], [data-row-divider], [data-media-resize], [data-blk-act], [data-tbl-act], .ls-tbl-col-handle, .ls-tbl-row-handle, .ls-tbl-col-resizer, .ls-tbl-row-resizer, .card-video-form')) {
    return;
  }
  const enteredTableWrap = e.target.closest('.card-mini-table-wrap.is-table-entered');
  if (enteredTableWrap && !e.target.closest('[data-table-dragbar]')) {
    return;
  }

  pointerAim=null;
  if(armNestedPickup(e)) return;
  resetDepth(pickupDepth);

  // Keep widget clicks intact. Crossing the drag threshold claims the gesture.
  const widgetSurface=e.target.closest('.card-widget-footer');
  if (widgetSurface && !spaceHeld && e.button===0) {
    const owner=widgetSurface.closest('.node');
    if (owner && armInnerBlockDrag(e,owner,widgetSurface.closest('.card-inner-block'),node(owner.dataset.id))) {
      e.preventDefault();
      return;
    }
  }

  // The dot belongs to one bullet. The gaps belong to the list itself.
  const listSurface=e.target.closest('.card-bullet-list');
  if (listSurface && !spaceHeld && e.button===0 && !e.shiftKey &&
      (e.target===listSurface || e.target.closest('.note-bullet-dot'))) {
    const card=listSurface.closest('.node');
    const block=e.target.closest('.card-inner-block');
    if (armInnerBlockDrag(e,card,block,node(card.dataset.id),{})) {
      e.preventDefault();
      return;
    }
  }

  // Latch ownership at press time. Waiting after a press never changes the drag into selection.
  const textHost = e.target.closest(CARD_TEXT_SELECTOR);
  if (textHost && !spaceHeld && e.button===0 && !e.metaKey && !e.ctrlKey) {
    const owner=textHost.closest('.node');
    const movable=canMoveCardText(textHost);
    const intent=cardTextIntent({
      onlyTitle:titleMovesCard(owner,textHost.closest('.card-inner-block')),
      focused:document.activeElement===textHost,
      option:e.altKey,shift:e.shiftKey,touch:e.pointerType==='touch',movable
    });
    if (intent==='card') {
      e.preventDefault();
      armWholeCard(e,owner,owner.dataset.id);
      return;
    }
    if (intent==='pickup' && armInnerBlockDrag(e,owner,textHost.closest('.card-inner-block'),
        node(owner.dataset.id),{textHost})) {
      e.preventDefault();
      clearHoverUnder(false);
      return;
    }
    activateCardText(textHost);
    return;
  }

  // 2. Check inner-block reorder/split/container drop vs whole-card drag
  const card = e.target.closest('.node');
  if (card && !spaceHeld && e.button === 0 && !e.target.closest('button, input, textarea, [contenteditable="true"], [data-note-editor], [data-quick-note], .note-checkbox, [data-progress-track], [data-progress-ring], [data-rating-node], [data-cw-toggle], [data-cw-field], [data-cw-meal-text], [data-cw-goal-title], [data-cw-goal-notes], [data-cw-day-margin], [data-cw-day-text], [data-cw-img-drop], [data-blk-act], .card-media-placeholder')) {
    const id = card.dataset.id;
    const n = node(id);
    const innerBlockEl = e.target.closest('.card-inner-block[data-block-draggable="1"]');
    if (innerBlockEl && !titleMovesCard(card,innerBlockEl)) {
      const armed = armInnerBlockDrag(e, card, innerBlockEl, n, {
        tableWrap: e.target.closest('.card-mini-table-wrap'),
        tableCell: e.target.closest('[data-table-cell]')
      });
      if (armed) e.preventDefault();
      return;
    }
    if (n && n.parent !== null) {
      armWholeCard(e,card,id);
      return;
    }
  }

  // 3. Space+drag or middle-mouse drag pans the canvas
  if (spaceHeld || e.button === 1) {
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    panDrag = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
    $('#viewport').classList.add('panning');
    return;
  }

  // 4. Empty canvas left-press starts marquee area selection (click without drag clears selection)
  if (!card && e.button === 0) {
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    clearPickupDepth();
    clearHoverUnder();
    marqueeDrag = {
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      shiftKey: e.shiftKey,
      baseIds: e.shiftKey ? new Set(activeSelectedIds()) : new Set()
    };
  }
});

window.addEventListener('pointermove', e => {
  if (resizeState) {
    const target = node(resizeState.id);
    if (!target) return;
    const dx = (e.clientX - resizeState.startX) / pan.scale;
    const dy = (e.clientY - resizeState.startY) / pan.scale;
    target.style = target.style || {};
    const nextW = Math.min(560, Math.max(120, Math.round(resizeState.origW + dx)));
    const reqH = Math.min(520, Math.max(44, Math.round(resizeState.origH + dy)));
    target.style.customWidth = nextW;
    target.style.customHeight = reqH;
    resizeState.changed = true;
    // Measure actual un-crushed DOM height at the new width so neighbors NEVER overlap!
    const el = $(`#nodes .node[data-id="${resizeState.id}"]`);
    delete measuredHeights[resizeState.id];
    if (el) {
      el.style.width = `${nextW}px`;
      el.style.minHeight = `${reqH}px`;
      const actualH = Math.ceil(el.offsetHeight || reqH);
      measuredHeights[resizeState.id] = actualH;
      target.style.customHeight = Math.max(reqH, actualH);
    }
    layout();
    syncLiveResizeDOM(resizeState.id);
    return;
  }

  if (marqueeDrag) {
    const dist = Math.hypot(e.clientX - marqueeDrag.startX, e.clientY - marqueeDrag.startY);
    if (!marqueeDrag.active && dist > 4) {
      marqueeDrag.active = true;
      positionFloatBar();
    }
    if (marqueeDrag.active) {
      const x1 = Math.min(marqueeDrag.startX, e.clientX);
      const y1 = Math.min(marqueeDrag.startY, e.clientY);
      const x2 = Math.max(marqueeDrag.startX, e.clientX);
      const y2 = Math.max(marqueeDrag.startY, e.clientY);
      const box = $('#marquee-box');
      if (box) {
        box.classList.add('active');
        box.style.left = `${x1}px`;
        box.style.top = `${y1}px`;
        box.style.width = `${Math.max(1, x2 - x1)}px`;
        box.style.height = `${Math.max(1, y2 - y1)}px`;
      }
      const vpRect = $('#viewport').getBoundingClientRect();
      const next = new Set(marqueeDrag.baseIds);
      for (const [id, p] of Object.entries(positions)) {
        const sx1 = vpRect.left + p.x * pan.scale + pan.x;
        const sy1 = vpRect.top + p.y * pan.scale + pan.y;
        const sx2 = sx1 + p.width * pan.scale;
        const sy2 = sy1 + p.height * pan.scale;
        if (sx2 >= x1 && sx1 <= x2 && sy2 >= y1 && sy1 <= y2) {
          next.add(id);
        }
      }
      setSelection(next);
      $$('#nodes .node').forEach(el => {
        el.classList.toggle('selected', selectedIds.has(el.dataset.id));
      });
    }
    return;
  }

  if (panDrag) {
    cancelCameraPanAnim();
    pan.x = panDrag.origX + (e.clientX - panDrag.startX);
    pan.y = panDrag.origY + (e.clientY - panDrag.startY);
    updateStageTransform();
    return;
  }

  if (dragState) {
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (!dragState.active && dist > 6) {
      dragState.active = true;
      clearPickupDepth();
      clearHoverUnder();
      setSelection([dragState.id], dragState.id);
      const origNode = node(dragState.id, dragState.originalNodes);
      const subCount = descendants(dragState.id, dragState.originalNodes).length;
      const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(dragState.id) : dragState.id;
      const sourceCard = $(`#nodes .node[data-id="${safeId}"]`);

      ghostEl = document.createElement('div');
      ghostEl.className = 'drag-ghost';
      ghostEl.style.width = `${dragState.cardWidth.toFixed(1)}px`;
      ghostEl.style.height = `${dragState.cardHeight.toFixed(1)}px`;

      const scaleWrap = document.createElement('div');
      scaleWrap.className = 'drag-ghost-scale';
      scaleWrap.style.transform = `scale(${pan.scale})`;

      if (sourceCard) {
        const clone = sourceCard.cloneNode(true);
        clone.classList.remove('is-drag-placeholder', 'is-resizing', 'show-under-preview', 'just-settled');
        clone.classList.add('selected');
        clone.removeAttribute('data-id');
        clone.querySelectorAll('.fold-btn, .node-quick-add, .resize-handle, .under-header-preview').forEach(el => el.remove());
        // Prefix SVG pattern/mask IDs inside the clone so they never collide with the canvas placeholder
        clone.querySelectorAll('svg [id]').forEach(el => {
          const oldId = el.getAttribute('id');
          if (!oldId) return;
          const nextId = `ghost_${oldId}`;
          el.setAttribute('id', nextId);
          clone.querySelectorAll('svg [fill], svg [mask]').forEach(refEl => {
            ['fill', 'mask'].forEach(attr => {
              const v = refEl.getAttribute(attr);
              if (v && v.includes(`#${oldId}`)) {
                refEl.setAttribute(attr, v.replaceAll(`#${oldId}`, `#${nextId}`));
              }
            });
          });
        });
        scaleWrap.appendChild(clone);
      } else {
        const st = origNode ? effectiveStyle(origNode) : settings;
        scaleWrap.innerHTML = `<div class="node" style="width:${Math.round(dragState.cardWidth / Math.max(0.1, pan.scale))}px;background:${st.fill};"><div class="node-body"><div class="node-title" style="font-family:${fontVar(st.font)};font-weight:${st.bold ? 600 : 500};">${escapeHTML(origNode ? origNode.title : '')}</div></div></div>`;
      }

      ghostEl.appendChild(scaleWrap);
      if (subCount > 0) {
        const countBadge = document.createElement('span');
        countBadge.className = 'drag-ghost-count';
        countBadge.textContent = `+${subCount}`;
        ghostEl.appendChild(countBadge);
      }
      const dropBadge = document.createElement('div');
      dropBadge.className = 'drag-ghost-badge';
      ghostEl.appendChild(dropBadge);

      document.body.appendChild(ghostEl);
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragState.lastMoveTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      updateGhostTransform(e.clientX, e.clientY, dragState);
      applyPreviewTransforms(dragState);
    }
    if (dragState.active) {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const dt = Math.max(8, now - (dragState.lastMoveTime || now));
      const moveDist = Math.hypot(e.clientX - (dragState.lastX ?? e.clientX), e.clientY - (dragState.lastY ?? e.clientY));
      const instSpeed = (moveDist / dt) * 1000;
      const alpha = instSpeed > (dragState.speed || 0) ? 0.55 : 0.35;
      dragState.speed = (dragState.speed || 0) * (1 - alpha) + instSpeed * alpha;
      dragState.lastY = e.clientY;
      dragState.lastMoveTime = now;

      updateGhostTransform(e.clientX, e.clientY, dragState);
      const world = screenToWorld(e.clientX, e.clientY);
      dragState.lastWorldX = world.x;
      dragState.lastWorldY = world.y;

      const prevPending = dragState.pendingChildTarget;
      const target = hitTestDropTarget(world.x, world.y, dragState, false);
      previewNodeDrop(dragState, target);

      if (!dragState.pendingChildTarget) {
        if (dragState.dwellTimer) {
          clearTimeout(dragState.dwellTimer);
          dragState.dwellTimer = 0;
        }
      } else if (dragState.pendingChildTarget !== prevPending || dragState.speed >= 260 || !dragState.dwellTimer) {
        if (dragState.dwellTimer) {
          clearTimeout(dragState.dwellTimer);
          dragState.dwellTimer = 0;
        }
        const delay = dragState.speed >= 260 ? 250 : 120;
        dragState.dwellTimer = setTimeout(() => {
          if (!dragState || !dragState.active) return;
          dragState.dwellTimer = 0;
          dragState.speed = 0;
          const nextTarget = hitTestDropTarget(dragState.lastWorldX, dragState.lastWorldY, dragState, true);
          previewNodeDrop(dragState, nextTarget);
        }, delay);
      }
    }
  }
});

function cleanupDrag(cancel = false) {
  if (resizeState) {
    const info = resizeState;
    resizeState = null;
    $$('#nodes .node.is-resizing').forEach(el => el.classList.remove('is-resizing'));
    if (cancel) {
      nodes = info.originalNodes;
      settings = info.originalSettings;
      layout();
      render();
    } else if (info.changed) {
      pushHistory({ nodes: info.originalNodes, settings: info.originalSettings });
      layout();
      persist();
      render();
    } else {
      positionFloatBar();
    }
  }

  if (marqueeDrag) {
    const wasActive = marqueeDrag.active;
    const shiftHeld = marqueeDrag.shiftKey;
    marqueeDrag = null;
    const box = $('#marquee-box');
    if (box) box.classList.remove('active');
    if (!wasActive && !shiftHeld && activeSelectedIds().length) {
      clearSelection();
      updateSelectionClasses();
    } else if (wasActive) {
      syncToolbar();
    }
  }

  const settlingGhost = ghostEl;
  ghostEl = null;

  if (dragState) {
    const info = dragState;
    dragState = null;
    if (info.dwellTimer) {
      clearTimeout(info.dwellTimer);
      info.dwellTimer = 0;
    }
    if (info.active) {
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      consumeDragClick();
      finishNodeDrag(info, cancel);

      if (settlingGhost && !reducedMotion) {
        const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(info.id) : info.id;
        const landedEl = document.querySelector(`#nodes .node[data-id="${safeId}"]`);
        if (landedEl) {
          const rect = landedEl.getBoundingClientRect();
          landedEl.style.transition = 'none';
          landedEl.style.opacity = '0';
          settlingGhost.classList.add('settling');
          void settlingGhost.offsetWidth;
          settlingGhost.style.transform = `translate3d(${rect.left.toFixed(1)}px, ${rect.top.toFixed(1)}px, 0) scale(1) rotate(0deg)`;
          let handedOff = false;
          const finishHandoff = () => {
            if (handedOff) return;
            handedOff = true;
            if (landedEl.isConnected) {
              // Commit opacity: 1 synchronously while transition is still 'none' to prevent any opacity fade flicker
              landedEl.style.opacity = '';
              void landedEl.offsetHeight;
            }
            settlingGhost.remove();
            requestAnimationFrame(() => {
              if (landedEl.isConnected) landedEl.style.transition = '';
            });
          };
          settlingGhost.addEventListener('transitionend', ev => {
            if (ev.target === settlingGhost && ev.propertyName === 'transform') finishHandoff();
          });
          setTimeout(finishHandoff, 225);
        } else {
          settlingGhost.remove();
        }
      } else if (settlingGhost) {
        settlingGhost.remove();
      }
    } else if (settlingGhost) {
      settlingGhost.remove();
    }
  } else if (settlingGhost) {
    settlingGhost.remove();
  }

  if (panDrag) {
    panDrag = null;
    $('#viewport').classList.remove('panning');
  }
}

window.addEventListener('pointerup', () => cleanupDrag(false));
window.addEventListener('pointercancel', () => cleanupDrag(true));
window.addEventListener('blur', () => cleanupDrag(true));

$('#viewport').addEventListener('wheel', e => {
  e.preventDefault();
  cancelCameraPanAnim();
  if (e.ctrlKey || e.metaKey) {
    const rect = $('#viewport').getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = Math.exp(-e.deltaY * 0.004);
    const nextScale = Math.min(2.2, Math.max(0.3, pan.scale * factor));
    pan.x = mx - (mx - pan.x) * (nextScale / pan.scale);
    pan.y = my - (my - pan.y) * (nextScale / pan.scale);
    pan.scale = nextScale;
  } else {
    pan.x -= e.deltaX;
    pan.y -= e.deltaY;
  }
  updateStageTransform();
}, { passive: false });

function openContextMenuAt(clientX, clientY) {
  const sel = node(selectedId);
  if (!sel) return;
  const menu = $('#context-menu');
  const selectEl = $('#ctx-parent');
  if (sel.parent === null) {
    selectEl.disabled = true;
    selectEl.innerHTML = '<option>Root node</option>';
  } else {
    selectEl.disabled = false;
    selectEl.innerHTML = nodes
      .filter(n => n.id !== sel.id)
      .map(n => `<option value="${escapeHTML(n.id)}" ${n.id === sel.parent ? 'selected' : ''}>${escapeHTML(n.title)}</option>`)
      .join('');
  }
  menu.style.left = `${Math.max(12, Math.min(window.innerWidth - 236, clientX))}px`;
  menu.style.top = `${Math.max(76, Math.min(window.innerHeight - 280, clientY))}px`;
  menu.classList.add('open');
}

$('#nodes').addEventListener('contextmenu', e => {
  const card = e.target.closest('.node');
  if (!card) return;
  e.preventDefault();
  setSelection([card.dataset.id], card.dataset.id);
  render();
  openContextMenuAt(e.clientX, e.clientY);
});

$('#ctx-parent').addEventListener('change', e => {
  const newParentId = e.target.value;
  if (isDescendantIn(nodes, newParentId, selectedId)) {
    const moving = node(selectedId);
    const target = node(newParentId);
    if (reorderNode(selectedId, newParentId, 'promote-inside') && moving && target) {
      toast(`Moved "${moving.title}" under "${target.title}"`);
    }
  } else {
    reparent(selectedId, newParentId);
  }
  $('#context-menu').classList.remove('open');
});

function duplicateNode(id) {
  const orig = node(id);
  if (!orig) return null;
  pushHistory();
  const idMap = new Map();
  const subIds = [orig.id, ...descendants(orig.id).map(d => d.id)];
  subIds.forEach(oldId => idMap.set(oldId, uid()));
  const clones = subIds.map(oldId => {
    const src = node(oldId);
    const copy = structuredClone(src);
    copy.id = idMap.get(oldId);
    if (oldId === orig.id) {
      copy.parent = orig.parent !== null ? orig.parent : orig.id;
      copy.title = `${orig.title} copy`;
      if (copy.titleHtml) copy.titleHtml = `${copy.titleHtml} copy`;
    } else {
      copy.parent = idMap.get(src.parent);
    }
    return normalizeNode(copy);
  });
  const origIdx = nodes.findIndex(n => n.id === orig.id);
  nodes.splice(origIdx >= 0 ? origIdx + 1 : nodes.length, 0, ...clones);
  const newRootId = idMap.get(orig.id);
  setSelection([newRootId], newRootId);
  layout();
  persist();
  render();
  ensureVisible(newRootId);
  toast('Duplicated card');
  return newRootId;
}

function resetNodeAppearance(ids) {
  const targetIds = (Array.isArray(ids) && ids.length ? ids : activeSelectedIds()).filter(id => Boolean(node(id)));
  if (!targetIds.length) return;
  pushHistory();
  targetIds.forEach(id => {
    const n = node(id);
    if (!n) return;
    delete n.style;
    delete measuredHeights[id];
  });
  layout();
  persist();
  render();
  toast('Reset card appearance');
}

function resetCardTypography(scope = 'node') {
  const selList = activeSelectedIds();
  if (!selList.length) return;
  const typoKeys = ['font', 'size', 'bold', 'fontWeight', 'italic', 'underline', 'strike', 'textColor', 'letterSpacing', 'lineHeight', 'textTransform', 'align'];
  const idSet = new Set();
  selList.forEach(id => {
    const n = node(id);
    if (!n) return;
    idSet.add(id);
    if (scope === 'branch') descendants(id).forEach(d => idSet.add(d.id));
  });
  pushHistory();
  idSet.forEach(id => {
    const n = node(id);
    if (!n || !n.style) return;
    typoKeys.forEach(k => { delete n.style[k]; });
    if (!Object.keys(n.style).length) delete n.style;
    delete measuredHeights[id];
  });
  layout();
  persist();
  render();
  toast(scope === 'branch' ? 'Reset branch typography to inherited defaults' : 'Reset card typography to inherited defaults');
}

$('#context-menu').addEventListener('click', e => {
  const btn = e.target.closest('[data-ctx]');
  if (!btn) return;
  const act = btn.dataset.ctx;
  $('#context-menu').classList.remove('open');
  if (act === 'rename') { beginTitleEdit(selectedId, false); }
  else if (act === 'duplicate') duplicateNode(selectedId);
  else if (act === 'child') addChild(selectedId);
  else if (act === 'sibling') addSibling(selectedId);
  else if (act === 'note') { beginNoteEdit(selectedId); }
  else if (act === 'fold') toggleFold(selectedId);
  else if (act === 'reset-style') resetNodeAppearance(activeSelectedIds());
  else if (act === 'delete') deleteNode(selectedId);
});

$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);


document.addEventListener('click', e => {
  if (typeof handleFontSystemOutsideClick === 'function') {
    handleFontSystemOutsideClick(e);
  }
  const inFontPopup = Boolean(e.target.closest('#font-dropdown, #font-bookmark-popover, #font-browser-popup, #font-library-popup, #font-lib-ctx-menu, [data-open-font-dropdown], [data-open-font-browser], [data-open-font-library], #sel-tb-font, #sel-font-drawer'));
  const inToolbarTrigger = Boolean(e.target.closest('.dd-panel, .dd-sub, .sel-inline-drawer, [data-dd], [data-map-tool-dd], [data-sub-dd], [data-sel-sub], [data-float="storage"], [data-float="text"], [data-float="line"], [data-float="card"], [data-float="card-layout"], [data-float="effects"], #btn-main-more, #btn-connectors-library-trigger'));
  if (!inFontPopup && !inToolbarTrigger) {
    $$('.dd-panel, .dd-sub').forEach(p => p.classList.remove('open'));
    $$('[data-map-tool-dd].active').forEach(b => b.classList.remove('active'));
    $$('[aria-expanded="true"]').forEach(b => {
      if (!b.closest('#text-selection-toolbar, #font-browser-popup, #font-library-popup')) {
        b.setAttribute('aria-expanded', 'false');
      }
    });
    if (typeof renderMainConnectorBtnIcon === 'function') renderMainConnectorBtnIcon();
  } else if (!inFontPopup && !e.target.closest('.dd-sub, .sel-inline-drawer, [data-sub-dd], [data-sel-sub]')) {
    closeSubOverlays();
  }
  if (!e.target.closest('#context-menu, [data-float="more"]')) $('#context-menu').classList.remove('open');
  if (selectedStructTarget && !inFontPopup && !e.target.closest('#text-selection-toolbar, .dd-sub, [data-select-container], .is-struct-selected')) {
    if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
  }
});

function navigateSpatial(key) {
  if (!selectedId || !positions[selectedId]) {
    const r = rootNode();
    if (r) { setSelection([r.id], r.id); updateSelectionClasses(); ensureVisible(r.id); }
    return;
  }
  const cur = positions[selectedId];
  const cx = cur.x + cur.width / 2;
  const cy = cur.y + cur.height / 2;
  let bestId = null;
  let bestScore = Infinity;
  for (const [id, p] of Object.entries(positions)) {
    if (id === selectedId) continue;
    const dx = (p.x + p.width / 2) - cx;
    const dy = (p.y + p.height / 2) - cy;
    if (key === 'ArrowRight' && dx <= 12) continue;
    if (key === 'ArrowLeft' && dx >= -12) continue;
    if (key === 'ArrowDown' && dy <= 12) continue;
    if (key === 'ArrowUp' && dy >= -12) continue;
    const primary = (key === 'ArrowLeft' || key === 'ArrowRight') ? Math.abs(dx) : Math.abs(dy);
    const cross = (key === 'ArrowLeft' || key === 'ArrowRight') ? Math.abs(dy) : Math.abs(dx);
    const score = primary + cross * 2.4;
    if (score < bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  if (bestId) {
    setSelection([bestId], bestId);
    render();
    ensureVisible(bestId);
  }
}

window.addEventListener('keydown', e => {
  if (typeof handleFontSystemKeydown === 'function' && handleFontSystemKeydown(e)) return;
  const ae = document.activeElement;
  const inTextField = Boolean(ae && (['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) || ae.isContentEditable));
  if (e.key === ' ' && !inTextField) {
    spaceHeld = true;
    $('#viewport').classList.add('panning');
    return;
  }
  if (e.key === 'Escape') {
    if (mediaResizeDrag || rowDividerDrag || tableCtrl.gesture) { cancelCardInteractions(); return; }

    if (typeof libDragState !== 'undefined' && libDragState) { finishLibDrag(true); return; }
    if (typeof attachmentDrag !== 'undefined' && attachmentDrag) { finishAttachmentSnapDrag(true); return; }
    if (typeof innerBlockDrag !== 'undefined' && innerBlockDrag) { finishInnerBlockDrag(true); return; }
    if ((dragState && dragState.active) || resizeState || marqueeDrag) { cleanupDrag(true); return; }
    if (editingNodeId) { commitInlineEdit(false); return; }
    if (editingNoteId) { commitNoteEdit(false); return; }
    if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
    const hadElementsDrawer = Boolean($('#elements-drawer.open'));
    if (hadElementsDrawer && typeof toggleElementsDrawer === 'function') toggleElementsDrawer(false);
    const hadOverlay = Boolean(hadElementsDrawer || $('.dd-panel.open') || $('#context-menu.open') || $('#preview-view.open') || $('#search-modal.open') || $('#help-modal.open'));
    $('#preview-view').classList.remove('open');
    $('#search-modal').classList.remove('open');
    $('#help-modal').classList.remove('open');
    closeOverlays();
    if (!hadOverlay && activeSelectedIds().length) {
      clearSelection();
      updateSelectionClasses();
      return;
    }
    if (!hadOverlay && typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) {
      closeComponentCreator();
    }
    return;
  }

  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openSearch();
    return;
  }

  if (inTextField) return;
  if ($('#preview-view').classList.contains('open')) return;

  // Seamless type-to-write when the under-header preview is revealed (no click needed!)
  if (hoverUnderOpenCard && !mod && !e.altKey && !editingNodeId && !editingNoteId && e.key.length === 1 && e.key !== ' ') {
    const openCard = hoverUnderOpenCard;
    const id = openCard.dataset.id;
    if (id && node(id)) {
      e.preventDefault();
      clearPickupDepth();
      // Preserve expanded preview height BEFORE removing show-under-preview so transition into typing has zero shift
      const targetH = previewHoverHeights[id] || Math.ceil(openCard.offsetHeight || 0);
      clearHoverUnder(false);
      if (targetH > 0) measuredHeights[id] = targetH;
      beginNoteEdit(id, { seedChar: e.key });
      return;
    }
  }

  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
    return;
  }
  if (mod && e.key === '.') {
    if (!selectedId || !node(selectedId)) return;
    e.preventDefault();
    toggleFold(selectedId);
    return;
  }
  const action=cardKeyAction(e);
  if (action) {
    if (!selectedId || !node(selectedId) || tableCtrl.enteredNodeId || $('#help-modal.open') || $('#search-modal.open')) return;
    if (ae?.matches('button,a,[role="button"]')) return;
    e.preventDefault();
    if (e.repeat && (action==='body'||action==='sibling')) return;
    if (action==='sibling') createRelatedCard(selectedId,action);
    else {
      enterBody(node(selectedId),action==='indent'?1:action==='outdent'?-1:0);
      if (action==='body') pendingChild={id:selectedId};
    }
  } else if (e.key === 'F2') {
    if (!selectedId || !node(selectedId)) return;
    e.preventDefault();
    beginTitleEdit(selectedId, false);
  } else if (e.key === 'Backspace' || e.key === 'Delete') {
    if (!selectedId || !node(selectedId)) return;
    e.preventDefault();
    deleteNode(selectedId);
  } else if (e.key === '?') {
    e.preventDefault();
    $('#help-modal').classList.add('open');
  } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    navigateSpatial(e.key);
  } else if (!mod && !e.altKey && e.key.length === 1 && e.key !== ' ' && selectedId && node(selectedId)) {
    e.preventDefault();
    beginTitleEdit(selectedId, false);
    const editable = $(`[data-edit-title="${selectedId}"]`);
    if (editable) {
      editable.textContent = e.key;
      focusEditable(editable, false);
    }
  }
});

window.addEventListener('keyup', e => {
  if (e.key === ' ') {
    spaceHeld = false;
    if (!panDrag) $('#viewport').classList.remove('panning');
  }
});


// Deliberate structural selection click listener on #nodes (NEVER on hover!)
const structNodesEl = $('#nodes');
if (structNodesEl) {
  structNodesEl.addEventListener('click', e => {
    // 1. Clicking a container header selects that container structurally (excluding title/badge edit & mini buttons)
    const ctrHead = e.target.closest('.card-container-head[data-select-container]');
    if (ctrHead && !e.target.closest('.card-container-title, .card-container-badge, .card-container-btn, .mini-tbl-btn')) {
      e.stopPropagation();
      const cid = ctrHead.dataset.selectContainer;
      const nid = ctrHead.dataset.selectNode || ctrHead.closest('.node')?.dataset?.id;
      if (nid && cid) selectStructuralTarget(nid, [cid], 'container');
      return;
    }
    // 2. Shift+click on any inner block (or clicking a list wrapper border directly) selects it structurally
    const listWrap = e.target.matches('.card-bullet-list[data-list-id]') ? e.target : null;
    if (listWrap) {
      const nid = listWrap.closest('.node')?.dataset?.id;
      const lid = listWrap.dataset.listId;
      if (nid && lid) {
        e.stopPropagation();
        selectStructuralTarget(nid, [lid], 'container');
        return;
      }
    }
    if (e.shiftKey) {
      const blkEl = e.target.closest('.card-inner-block[data-inner-block]');
      const bid = blkEl?.dataset?.innerBlock;
      const nid = blkEl?.closest('.node')?.dataset?.id;
      if (nid && bid && bid !== 'head') {
        e.stopPropagation();
        e.preventDefault();
        const isCtr = blkEl.classList.contains('card-container-block') || blkEl.classList.contains('card-bullet-list');
        selectStructuralTarget(nid, [bid], isCtr ? 'container' : 'block');
      }
    }
  });
}


// ---------- 3. Dynamic Live Magnetic Snap-Drag (ZERO Dashed Boxes) + Sibling Prefix & Cap Editing ----------
let attachmentDrag = null;

// Sibling step badge prefix input inside widget submenu
const badgePrefixInput = $('#badge-prefix-input');
if (badgePrefixInput) {
  const applyPrefixFromInput = () => {
    const selList = activeSelectedIds();
    const nid = selList[0] || (rootNode() && rootNode().id);
    if (nid) applySiblingBadgePrefix(nid, badgePrefixInput.value);
  };
  badgePrefixInput.addEventListener('change', applyPrefixFromInput);
  badgePrefixInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      applyPrefixFromInput();
      badgePrefixInput.blur();
    }
  });
}

function beginPillCapEdit(capEl) {
  if (!capEl || capEl.classList.contains('is-editing')) return;
  const nodeId = capEl.dataset.editCap;
  const target = node(nodeId);
  if (!target) return;
  capEl.classList.add('is-editing');
  capEl.setAttribute('contenteditable', 'true');
  capEl.setAttribute('spellcheck', 'false');
  focusEditable(capEl, true);

  const commit = (save) => {
    capEl.classList.remove('is-editing');
    capEl.removeAttribute('contenteditable');
    capEl.removeEventListener('blur', onBlur);
    capEl.removeEventListener('keydown', onKey);
    if (save) {
      const nextText = String(capEl.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 22);
      if (nextText !== (target.capLabel || '')) {
        pushHistory();
        target.capLabel = nextText || 'LABEL';
        persist();
      }
    }
    render();
  };
  const onBlur = () => commit(true);
  const onKey = ev => {
    ev.stopPropagation();
    if (ev.key === 'Enter') { ev.preventDefault(); commit(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); commit(false); }
  };
  capEl.addEventListener('blur', onBlur);
  capEl.addEventListener('keydown', onKey);
}

function beginSiblingBadgePrefixEdit(badgeEl) {
  if (!badgeEl || badgeEl.classList.contains('is-editing')) return;
  const nodeId = badgeEl.dataset.editBadge;
  const target = node(nodeId);
  if (!target) return;
  const st = effectiveStyle(target);
  const currentPrefix = st.badgePrefix !== undefined ? st.badgePrefix : 'STEP';
  badgeEl.classList.add('is-editing');
  badgeEl.setAttribute('contenteditable', 'true');
  badgeEl.setAttribute('spellcheck', 'false');
  badgeEl.textContent = currentPrefix;
  focusEditable(badgeEl, true);

  let committed = false;
  const commit = (save) => {
    if (committed) return;
    committed = true;
    badgeEl.classList.remove('is-editing');
    badgeEl.removeAttribute('contenteditable');
    badgeEl.removeEventListener('blur', onBlur);
    badgeEl.removeEventListener('keydown', onKey);
    if (save) {
      // Strip trailing numbers if user typed e.g. "IDEA 1" so siblings become IDEA 1, IDEA 2, IDEA 3
      const raw = String(badgeEl.textContent || '').replace(/\r?\n/g, ' ').trim();
      const cleaned = raw.replace(/\s+\d+$/, '').trim();
      applySiblingBadgePrefix(nodeId, cleaned, 'siblings');
    } else {
      render();
    }
  };
  const onBlur = () => commit(true);
  const onKey = ev => {
    ev.stopPropagation();
    if (ev.key === 'Enter') { ev.preventDefault(); commit(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); commit(false); }
  };
  badgeEl.addEventListener('blur', onBlur);
  badgeEl.addEventListener('keydown', onKey);
}

$('#nodes').addEventListener('dblclick', e => {
  const capEl = e.target.closest('[data-edit-cap]');
  if (capEl) {
    e.stopPropagation();
    e.preventDefault();
    if (attachmentDrag && attachmentDrag.holdTimer) clearTimeout(attachmentDrag.holdTimer);
    attachmentDrag = null;
    beginPillCapEdit(capEl);
    return;
  }
  const badgeEl = e.target.closest('[data-edit-badge]');
  if (badgeEl) {
    e.stopPropagation();
    e.preventDefault();
    if (attachmentDrag && attachmentDrag.holdTimer) clearTimeout(attachmentDrag.holdTimer);
    attachmentDrag = null;
    beginSiblingBadgePrefixEdit(badgeEl);
  }
}, true);

function applyLiveAttachmentSlotPreview(st, cfg) {
  if (!st || !cfg || st.lastSlotId === cfg.id) return;
  st.lastSlotId = cfg.id;
  const el = st.liveEl;
  const cardEl = st.cardEl;
  if (!el || !cardEl) return;

  if (st.kind === 'badge') {
    const posClasses = ['pos-top-left', 'pos-top-center', 'pos-top-right', 'pos-bottom-left', 'pos-bottom-center', 'pos-bottom-right', 'pos-left-spine', 'pos-right-spine', 'pos-inline'];
    const overhangCardClasses = [
      'has-badge-overhang-frame', 'has-badge-overhang-left-spine', 'has-badge-overhang-right-spine',
      'has-badge-overhang-top-center', 'has-badge-overhang-bottom-center',
      'has-badge-overhang-top-left', 'has-badge-overhang-top-right',
      'has-badge-overhang-bottom-left', 'has-badge-overhang-bottom-right',
      'has-badge-duotone-frame', 'has-badge-duotone-left-spine', 'has-badge-duotone-right-spine',
      'has-badge-duotone-top-center', 'has-badge-duotone-bottom-center',
      'has-badge-duotone-top-left', 'has-badge-duotone-top-right',
      'has-badge-duotone-bottom-left', 'has-badge-duotone-bottom-right'
    ];
    el.classList.remove(...posClasses, 'card-badge-corner', 'card-badge-circle', 'card-badge-pill', 'card-badge-strip', 'card-badge-overhang', 'card-badge-duotone', 'card-badge-inline');
    cardEl.classList.remove('has-badge-strip-left', 'has-badge-strip-right', ...overhangCardClasses);

    const headEl = cardEl.querySelector('.node-head');
    if (st.origBadgeStyle === 'overhang') {
      el.classList.add('card-badge-overhang', `pos-${cfg.badgePos}`);
      if (cfg.badgePos === 'inline' && headEl) {
        if (el.parentElement !== headEl) headEl.insertBefore(el, headEl.firstChild);
      } else {
        cardEl.classList.add('has-badge-overhang-frame', `has-badge-overhang-${cfg.badgePos}`);
        if (el.parentElement !== cardEl) cardEl.appendChild(el);
      }
    } else if (st.origBadgeStyle === 'duotone') {
      el.classList.add('card-badge-duotone', `pos-${cfg.badgePos}`);
      if (cfg.badgePos === 'inline' && headEl) {
        if (el.parentElement !== headEl) headEl.insertBefore(el, headEl.firstChild);
      } else {
        cardEl.classList.add('has-badge-duotone-frame', `has-badge-duotone-${cfg.badgePos}`);
        if (el.parentElement !== cardEl) cardEl.appendChild(el);
      }
    } else if (cfg.badgePos === 'inline' && headEl) {
      el.classList.add('card-badge-inline');
      if (el.parentElement !== headEl) headEl.insertBefore(el, headEl.firstChild);
    } else if (cfg.badgePos === 'left-spine' || cfg.badgePos === 'right-spine') {
      el.classList.add('card-badge-strip', `pos-${cfg.badgePos}`);
      cardEl.classList.add(cfg.badgePos === 'right-spine' ? 'has-badge-strip-right' : 'has-badge-strip-left');
      if (el.parentElement !== cardEl) cardEl.appendChild(el);
    } else {
      const baseCls = st.origBadgeBaseClass || 'card-badge-corner';
      el.classList.add(baseCls, `pos-${cfg.badgePos}`);
      if (el.parentElement !== cardEl) cardEl.appendChild(el);
    }
  } else if (st.headerStyle === 'bar') {
    el.classList.remove('pos-top', 'pos-bottom', 'pos-left', 'pos-right', 'pos-top-accent');
    el.classList.add(`pos-${cfg.headerPos}`);
  } else if (st.headerStyle === 'pill-cap') {
    el.classList.remove('pos-top-left', 'pos-top-center', 'pos-top-right');
    el.classList.add(`pos-${cfg.headerPos}`);
  } else if (st.headerStyle === 'banner') {
    const bodyEl = cardEl.querySelector('.node-body');
    const headBlock = el.closest('.card-inner-block');
    if (bodyEl && headBlock) {
      const before = new Map(Array.from(bodyEl.querySelectorAll(':scope > .card-inner-block')).map(k => [k, k.getBoundingClientRect()]));
      el.classList.toggle('pos-bottom', cfg.headerPos === 'bottom');
      el.classList.toggle('pos-top', cfg.headerPos !== 'bottom');
      if (cfg.headerPos === 'bottom') {
        const preview = bodyEl.querySelector(':scope > .under-header-preview');
        bodyEl.insertBefore(headBlock, preview || null);
      } else {
        bodyEl.insertBefore(headBlock, bodyEl.firstChild);
      }
      animateFlipSiblings(bodyEl, before, null);
    }
  }
}

function activateAttachmentSnapDrag(st) {
  if (!st || st.active) return;
  st.active = true;
  clearPickupDepth();
  clearHoverUnder(false);
  document.body.classList.add('ls-cursor-grabbing');
  st.cardRect = st.cardEl.getBoundingClientRect();
  st.liveEl.classList.add('is-live-snapping');
  updateAttachmentSnapPreview(st, st.lastX, st.lastY);
}

function updateAttachmentSnapPreview(st, clientX, clientY) {
  if (!st || !st.active) return;
  st.lastX = clientX;
  st.lastY = clientY;
  st.cardRect = st.cardEl.getBoundingClientRect();
  const nearest = resolveNearestSnapSlot(st.configs, st.cardRect, clientX, clientY);
  st.nearest = nearest;
  if (nearest) {
    const changed = st.lastSlotId !== nearest.id;
    const before = changed && st.liveEl.getBoundingClientRect();
    applyLiveAttachmentSlotPreview(st, nearest);
    if (changed && st.headerStyle !== 'banner' && st.liveEl.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      st.motion?.cancel();
      const after = st.liveEl.getBoundingClientRect();
      const scale = st.cardRect.width / Math.max(1, st.cardEl.offsetWidth);
      const dx = (before.left - after.left + (before.width - after.width)/2) / scale;
      const dy = (before.top - after.top + (before.height - after.height)/2) / scale;
      st.motion = st.liveEl.animate([{translate:dx+'px '+dy+'px'}, {translate:'0px 0px'}],
        {duration:155, easing:'cubic-bezier(.2,.85,.3,1)'});
    }
    // Subtle magnetic tug toward cursor while snapped into the live slot (zero dashed boxes!)
    const sx = st.cardRect.left + st.cardRect.width * nearest.rx;
    const sy = st.cardRect.top + st.cardRect.height * nearest.ry;
    const tugX = Math.max(-8, Math.min(8, (clientX - sx) * 0.14));
    const tugY = Math.max(-8, Math.min(8, (clientY - sy) * 0.14));
    const isOverhangLive = st.liveEl.classList.contains('card-badge-overhang');
    const isCenteredX = !isOverhangLive && (st.liveEl.classList.contains('pos-top-center') || st.liveEl.classList.contains('pos-bottom-center'));
    const baseTx = isCenteredX ? 'translateX(-50%) ' : '';
    const liveScale = isOverhangLive ? '1.015' : '1.04';
    st.liveEl.style.transform = `${baseTx}translate3d(${tugX.toFixed(1)}px, ${tugY.toFixed(1)}px, 0) scale(${liveScale})`;
  }
}

function finishAttachmentSnapDrag(cancel = false) {
  if (!attachmentDrag) return;
  const st = attachmentDrag;
  attachmentDrag = null;
  st.motion?.cancel();
  if (st.holdTimer) clearTimeout(st.holdTimer);
  document.body.classList.remove('ls-cursor-grabbing');
  if (st.liveEl) {
    st.liveEl.classList.remove('is-live-snapping');
    st.liveEl.style.transform = '';
  }
  if (!st.active) return;
  if (cancel || !st.nearest || Math.hypot(st.lastX-st.startX, st.lastY-st.startY) < 4) {
    render();
    return;
  }
  if (st.kind === 'badge') applyBadgeSnap(st.nodeId, st.nearest.id);
  else applyHeaderSnap(st.nodeId, st.nearest.id);
}

$('#nodes').addEventListener('pointerdown', e => {
  if (e.button !== 0 || attachmentDrag) return;
  const att = e.target.closest('[data-drag-attachment]');
  if (!att || att.classList.contains('is-editing')) return;
  const cardEl = att.closest('.node');
  const nodeId = att.dataset.attachNode || (cardEl && cardEl.dataset.id);
  const target = node(nodeId);
  if (!cardEl || !target) return;

  e.preventDefault();
  e.stopPropagation();
  const kind = att.dataset.dragAttachment;
  const st = effectiveStyle(target);
  const configs = kind === 'badge'
    ? BADGE_SNAP_CONFIGS
    : (HEADER_SNAP_CONFIGS[st.headerStyle] || HEADER_SNAP_CONFIGS.bar);
  const liveEl = (kind === 'header' && st.headerStyle === 'banner')
    ? (att.closest('.node-head.is-banner-head') || att)
    : att;
  const origBadgeBaseClass = ['card-badge-corner', 'card-badge-circle', 'card-badge-pill'].find(c => att.classList.contains(c)) || 'card-badge-corner';

  attachmentDrag = {
    kind,
    headerStyle: st.headerStyle,
    origBadgeStyle: st.badgeStyle,
    nodeId,
    cardEl,
    sourceEl: att,
    liveEl,
    origBadgeBaseClass,
    configs,
    startX: e.clientX,
    startY: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    active: false,
    lastSlotId: null,
    nearest: null,
    holdTimer: setTimeout(() => {
      if (attachmentDrag && !attachmentDrag.active) {
        activateAttachmentSnapDrag(attachmentDrag);
      }
    }, 150)
  };
});

// ---------- 4. Spatial Inside-Card Block Drag Engine (Vertical, Multi-Column Rows, Containers & Table Block Drag) ----------
let innerBlockDrag = null;
let rowDividerDrag = null;
let mediaResizeDrag = null;

function animateFlipSiblings(containerEl, beforeRects, skipEl) {
  if (!containerEl || !beforeRects) return;
  const kids = Array.from(containerEl.querySelectorAll(':scope > .card-inner-block'));
  kids.forEach(el => {
    if (el === skipEl || typeof el.animate !== 'function') return;
    const prev = beforeRects.get(el);
    if (!prev) return;
    const next = el.getBoundingClientRect();
    const dy = prev.top - next.top;
    if (Math.abs(dy) < 1) return;
    el.animate(
      [{ transform: `translate3d(0, ${dy.toFixed(1)}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }],
      { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  });
}

// Only retain a short, local trajectory. Measure displacement over a window,
// not individual event deltas (trackpads and mice report at different rates).
const approach=[];
function recordApproach(e,now=performance.now()) {
  if(e.buttons || e.pointerType==='touch' || e.altKey || e.shiftKey) {
    approach.length=0;
    return;
  }
  while(approach.length && now-approach[0].time>160) approach.shift();
  const last=approach.at(-1);
  if(last && (now-last.time>100 || last.id!==e.pointerId)) approach.length=0;
  approach.push({x:e.clientX,y:e.clientY,time:now,id:e.pointerId});
}
function approachTo(e,now) {
  const end=approach.at(-1);
  if(!end || end.id!==e.pointerId || now-end.time>100) return null;
  // Count time inside a small resting area even if tiny movements keep firing.
  const x=e.clientX,y=e.clientY;
  let start=null,travel=0,prev={x,y},lastOutside=null;
  for(let i=approach.length-1;i>=0;i--) {
    const pt=approach[i];
    if(now-pt.time>160) break;
    const distance=Math.hypot(pt.x-x,pt.y-y);
    if(!lastOutside && distance>5) lastOutside=pt;
    travel+=Math.hypot(prev.x-pt.x,prev.y-pt.y);
    start=prev=pt;
    if(distance>=55) break;
  }
  if(!lastOutside || now-lastOutside.time>115 || !travel) return null;
  const dx=Math.abs(x-start.x),dy=Math.abs(y-start.y);
  const distance=Math.hypot(dx,dy);
  if(distance<14 || distance/travel<.72) return null;
  const speed=distance/Math.max(12,now-start.time);
  if(dy>dx*1.5) return 'vertical';
  if(dx>dy*2 && speed>=.25) return 'lateral';
  return null;
}

// The pointer must start on rendered text, not just in a full-width editor.
// Bounds are in screen pixels, including map zoom and wrapped/inline styles.
function textRunAt(host,x,y) {
  const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  for(let leaf=walker.nextNode();leaf;leaf=walker.nextNode()) {
    if(!leaf.nodeValue.trim()) continue;
    range.selectNodeContents(leaf);
    for(const r of range.getClientRects()) {
      if(r.width && x>=r.left-2 && x<=r.right+2 && y>=r.top-1 && y<=r.bottom+1) return r;
    }
  }
  return null;
}
// A lateral arrival is evidence, not a requirement. If the pointer has
// already settled or was browsing sibling rows, the highlighted block wins.
const HOLD_MS=170;
function arrivalAtPress(e,now) {
  const direction=approachTo(e,now);
  if(direction==='lateral') return 'side';
  if(direction==='vertical') return 'browse';
  const last=approach.at(-1);
  if(!last || last.id!==e.pointerId || now-last.time>95) return 'rest';
  for(let i=approach.length-1;i>=0;i--) {
    const p=approach[i],dt=now-p.time;
    if(dt>120) break;
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>8) return 'other';
  }
  return 'rest';
}
function textSweepStart(e,host,now) {
  if(!host?.textContent?.trim() || e.altKey || e.shiftKey || e.metaKey || e.ctrlKey ||
     e.pointerType==='touch') return null;
  const arrival=arrivalAtPress(e,now);
  if(arrival==='rest') return null;
  const line=textRunAt(host,e.clientX,e.clientY);
  if(!line) return null;
  const anchor=caretInHost(host,e.clientX,e.clientY);
  return anchor ? {line,anchor,arrival,furthestX:0} : null;
}
function sweepDecision(st,x,y,now) {
  const dx=Math.abs(x-st.startX),dy=Math.abs(y-st.startY);
  const distance=Math.hypot(dx,dy),age=now-st.startTime;
  const s=st.sweep;
  if(!s) return distance>(st.textHost?5:6)?'move':'wait';
  if(age>=HOLD_MS) {
    st.sweep=null;
    return distance>5?'move':'wait';
  }
  if(distance<=5) return 'wait';
  const h=Math.max(10,Math.min(30,s.line.height));
  const verticalLimit=Math.max(4,h*.29);
  // Compare against the furthest horizontal reach, not cumulative travel.
  // Tiny corrections should not count as a reversal on a high-rate mouse.
  const offset=x-st.startX;
  if(s.furthestX && (s.furthestX-offset)*Math.sign(s.furthestX)>Math.max(5,.3*h)) return 'move';
  if(dx>Math.abs(s.furthestX)) s.furthestX=offset;
  if(dy>verticalLimit || dx<dy*1.7) return 'move';
  const side=s.arrival==='side',browse=s.arrival==='browse';
  const span=Math.max(7,Math.min(15,.55*h))*(side?1:browse?1.65:1.25);
  // A single fast flick after moving down the list is more likely a drag
  // across columns. A measured turn tracing a line can still be selection.
  if(!side && dx>=9 && dx/Math.max(12,age)>.82) return 'move';
  if(dx<span) return 'wait';
  if(dx<dy*(side?2.2:3.4)) return 'move';
  return 'checkText';
}

function beginSweep(st,x,y) {
  const host=st.textHost;
  if(!host.isConnected) return false;
  const line=textRunAt(host,x,y);
  const start=st.sweep.line;
  if(!line || Math.min(start.bottom,line.bottom)-Math.max(start.top,line.top)<Math.min(start.height,line.height)*.5) return false;
  const anchor=st.sweep.anchor,focus=caretInHost(host,x,y);
  if(!focus || !host.contains(anchor.node) || (anchor.node===focus.node && anchor.offset===focus.offset)) return false;
  const sel=window.getSelection();
  if(!sel?.setBaseAndExtent) return false;
  st.selecting=true;
  releasePickup(st);
  hideTextSelectionToolbar();
  activateCardText(host);
  host.focus({preventScroll:true});
  document.body.classList.add('sweeping-text');
  sel.setBaseAndExtent(anchor.node,anchor.offset,focus.node,focus.offset);
  return true;
}
function extendSweep(st,x,y) {
  const host=st.textHost,anchor=st.sweep.anchor;
  if(!host.isConnected || !host.contains(anchor.node)) return;
  const r=host.getBoundingClientRect();
  let focus;
  if(y<r.top || y>r.bottom) {
    focus={node:host,offset:y<r.top?0:host.childNodes.length};
  } else {
    focus=caretInHost(host,Math.max(r.left+1,Math.min(r.right-1,x)),y);
  }
  if(focus) window.getSelection()?.setBaseAndExtent(anchor.node,anchor.offset,focus.node,focus.offset);
}
function resolveBlockMotion(st,e,now=performance.now()) {
  if(e.pointerId!==st.pointerId || st.active) return;
  const x=e.clientX,y=e.clientY;
  if(st.selecting) {extendSweep(st,x,y);return;}
  const decision=sweepDecision(st,x,y,now);
  if(decision==='wait') return;
  if(decision==='checkText' && beginSweep(st,x,y)) return;
  st.sweep=null;
  activateInnerBlockDrag(st,x,y);
}

function armInnerBlockDrag(e, cardEl, blockEl, nodeObj, opts = {}) {
  if (!cardEl || !blockEl || !nodeObj) return false;
  if (blockEl.dataset.innerBlock && isBlockLockedByContainer(nodeObj, blockEl.dataset.innerBlock, true)) return false;
  const bodyEl = cardEl.querySelector('.node-body');
  const blocks = bodyEl ? Array.from(bodyEl.querySelectorAll('.card-inner-block[data-block-draggable="1"]')) : [];
  if (!blocks.length) return false;
  const cardRect = cardEl.getBoundingClientRect();
  const startTime=performance.now();
  innerBlockDrag = {
    nodeId: nodeObj.id,
    cardEl,
    bodyEl,
    blockEl,
    blockKey: blockEl.dataset.innerBlock,
    startX: e.clientX,
    startY: e.clientY,
    startTime,
    sweep:textSweepStart(e,opts.textHost,startTime),
    selecting:false,
    cardRect,
    active: false,
    ghost: null,
    dropTargetKey: null,
    dropMode: null,
    grabOffsetX: e.clientX - blockEl.getBoundingClientRect().left,
    grabOffsetY: e.clientY - blockEl.getBoundingClientRect().top,
    textHost: opts.textHost || null,
    clickTextHost: opts.clickTextHost || null,
    textboxBody: opts.textboxBody || null,
    pointerId: e.pointerId,
    tableWrap: opts.tableWrap || null,
    tableCell: opts.tableCell || null,
  };
  pinPickup(innerBlockDrag);
  return true;
}

function activateInnerBlockDrag(st, clientX, clientY) {
  st.active = true;
  releaseCardEditor();
  const active=document.activeElement;
  if (active?.matches('[data-textbox-editor]')) active.blur();
  window.getSelection()?.removeAllRanges();
  hideTextSelectionToolbar();
  releasePickup(st);
  clearHoverUnder(false);
  if (typeof exitEnteredTable === 'function') exitEnteredTable();
  document.body.classList.add('ls-cursor-grabbing');
  const bRect = st.blockEl.getBoundingClientRect();
  const ghost = st.blockEl.cloneNode(true);
  ghost.inert = true;
  ghost.setAttribute("aria-hidden","true");
  ghost.classList.add('inner-pickup-ghost');
  if(st.blockEl.offsetWidth>0) {
    // Keep line wrapping and the exact grab point at every canvas zoom.
    st.pickupScale=bRect.width/Math.max(1,st.blockEl.offsetWidth);
    ghost.style.width=st.blockEl.offsetWidth+'px';
    if (st.blockEl.parentElement.matches('.card-bullet-list, .card-textbox-body') && ghost.querySelector('.node-content')) ghost.querySelector('.node-content').style.marginTop='0';
    const sourceStyle=getComputedStyle(st.blockEl);
    ghost.style.padding=sourceStyle.padding;
    ghost.style.font=sourceStyle.font;
    ghost.style.boxSizing='border-box';
    ghost.style.border='0';
    const cardStyle=getComputedStyle(st.cardEl);
    for(const name of ['--widget-color','--widget-fg','--widget-highlight','--card-fill'])
      ghost.style.setProperty(name,cardStyle.getPropertyValue(name));
    const bg=cardStyle.backgroundColor;
    ghost.style.background=bg==='rgba(0, 0, 0, 0)'?'var(--card-fill,var(--surface))':bg;
    ghost.style.color=cardStyle.color;
    ghost.style.textAlign=getComputedStyle(st.bodyEl).textAlign;
    ghost.classList.toggle('is-dark-fill',st.cardEl.classList.contains('is-dark-fill'));
    ghost.style.transformOrigin=(st.grabOffsetX/st.pickupScale)+'px '+(st.grabOffsetY/st.pickupScale)+'px';
  } else ghost.style.width = `${Math.max(96, bRect.width)}px`;
  ghost.style.transform=pickupTransform(st,clientX,clientY);
  document.body.appendChild(ghost);
  st.ghost = ghost;

  st.blockEl.classList.add('is-block-dragging-source');
}

// Row boundaries take precedence over the overlapping child hit boxes.
// Use the unchanged card under the projection, so animated shifts cannot
// make a stationary pointer alternate between the row and one column.
function rowEdgeTarget(body,bounds,x,y,previous) {
  if (x<bounds.left-12 || x>bounds.right+12 || y<bounds.top-12 || y>bounds.bottom+12) return null;
  const siblings=Array.from(body.children).filter(el=>el.dataset.cardRow || el.dataset.innerBlock);
  let closest=null;
  for (let i=0;i<siblings.length;i++) {
    const el=siblings[i], key=el.dataset.cardRow;
    if (!key) continue;
    const rect=el.getBoundingClientRect();
    if (!rect.height || !rect.width) continue;
    const band=Math.min(14,rect.height*.27);
    const upper=i===0?bounds.top-12:rect.top-10;
    const lower=i===siblings.length-1?bounds.bottom+12:rect.bottom+10;
    if (y<upper || y>lower) continue;
    const mode=y<rect.top+rect.height/2?'above':'below';
    const delta=mode==='above'?y-rect.top:rect.bottom-y;
    const tolerance=previous?.dropTargetKey===key && previous.dropMode===mode ? Math.min(4,rect.height*.09) : 0;
    if (delta>band+tolerance) continue;
    const distance=Math.abs(delta);
    if (!closest || distance<closest.distance) closest={key,mode,distance};
  }
  return closest;
}

function pickupTransform(st,x,y) {
  const scale=st.pickupScale||1;
  return 'translate3d('+(x-st.grabOffsetX/scale)+'px,'+(y-st.grabOffsetY/scale)+'px,0) scale('+scale*1.012+')';
}

// A vertical pull beginning under a dot or first letter should stay a
// reorder. Remember lateral steering, discounting it as the pointer travels
// down the page. Reversing towards either edge works from any grab point.
function trackSteering(st,x,y) {
  const last=st.steering || {min:st.startX,max:st.startX,y:st.startY};
  const decay=Math.abs(y-last.y)*.22;
  st.steering={min:Math.min(x,last.min+decay),max:Math.max(x,last.max-decay),y};
}
function placementOnBlock(st,key,r,x,y,listRow,container) {
  const fx=(x-r.left)/Math.max(1,r.width),fy=(y-r.top)/Math.max(1,r.height);
  const last=st.dropTargetKey===key?st.dropMode:null;
  const slack=Math.min(.12,4/Math.max(1,r.height));
  const mid=.5+(last==='above'?slack:last==='below'?-slack:0);
  const reorder=fy<mid?'above':'below';
  if(listRow) return reorder;
  if(container && fy>.2 && fy<.8 && fx>(last==='left'?.24:.16) && fx<(last==='right'?.76:.84)) return 'into-container';
  if(r.height<20 || fy<.1 || fy>.9) return reorder;
  const side=fx<(last==='left'?.27:.20)?'left':fx>(last==='right'?.73:.80)?'right':null;
  if(!side || last===side) return side || reorder;
  const threshold=Math.max(9,Math.min(20,r.width*.075));
  const steering=st.steering;
  const reach=side==='left'?steering.max-x:x-steering.min;
  return reach>=threshold?side:reorder;
}

function updateInnerBlockReorder(st, clientX, clientY) {
  if (!st || !st.active) return;
  if(st.ghost) st.ghost.style.transform=pickupTransform(st,clientX,clientY);
  trackSteering(st,clientX,clientY);

  const dest=st.cardEl.isConnected ? hitTestCardAtClient(clientX,clientY) : st.cardEl;
  if (st.cardEl.isConnected && dest!==st.destination) {
    clearProjection(st);
    st.destination=dest;
    st.dropTargetKey=st.dropMode=null;
  }
  if (!dest) return;
  const body=dest===st.cardEl ? st.bodyEl : dest.querySelector('.node-body');
  const sourceGroupBody=st.blockEl.parentElement.matches('.card-bullet-list, .card-textbox-body')
    ? st.blockEl.parentElement
    : null;
  const inside=sourceGroupBody?.getBoundingClientRect();
  const withinGroup=dest===st.cardEl && inside && clientX>=inside.left && clientX<=inside.right &&
    clientY>=inside.top-3 && clientY<=inside.bottom+3;
  const bounds = dest.getBoundingClientRect();
  const srcCtrBody = st.blockEl.closest('.card-row-group')?.parentElement?.matches('.card-container-body')
    ? st.blockEl.closest('.card-row-group').parentElement
    : null;
  const edge = !withinGroup && (
    rowEdgeTarget(body, bounds, clientX, clientY, st) ||
    (dest === st.cardEl && srcCtrBody && rowEdgeTarget(srcCtrBody, srcCtrBody.getBoundingClientRect(), clientX, clientY, st))
  );
  if (edge) {
    if(st.depth) resetDepth(st.depth);
    st.dropTargetKey=edge.key;
    st.dropMode=edge.mode;
    scheduleProjection(st,dest,[st.blockKey,edge.key,edge.mode],clientX,clientY);
    return;
  }
  if(dest===st.cardEl) {
    // Returning to the starting slot cancels a move. Keep full-width row
    // edges available even when the source is one of the row's columns.
    const home=st.blockEl.getBoundingClientRect();
    if(clientX>=home.left && clientX<=home.right && clientY>=home.top && clientY<=home.bottom) {
      clearProjection(st);
      st.dropTargetKey=st.dropMode=null;
      return;
    }
  }
  if (!withinGroup) {
    const nested=nestedPlacement(st,dest,clientX,clientY,()=>{
      if(innerBlockDrag===st && st.active) updateInnerBlockReorder(st,clientX,clientY);
    });
    if(nested) {
      st.dropTargetKey=nested.key;
      st.dropMode=nested.mode;
      scheduleProjection(st,dest,[st.blockKey,nested.key,nested.mode],clientX,clientY);
      return;
    }
  } else if(st.depth) resetDepth(st.depth);
  const pool=withinGroup ? Array.from(sourceGroupBody.children) :
    Array.from(body.querySelectorAll('.card-inner-block[data-block-draggable="1"]'));
  const candidates=pool.filter(el=>{
    if (el===st.blockEl || st.blockEl.contains(el)) return false;
    if (withinGroup) return true;
    if (el.contains(st.blockEl)) return false;
    // Non-compatible blocks target the group. Only compatible rows can nest in another list or text box.
    const parentShell=el.parentElement.matches('.card-bullet-list')
      ? el.parentElement
      : el.parentElement.matches('.card-textbox-body')
        ? el.parentElement.closest('.card-textbox-block[data-textbox-id]')
        : null;
    if (parentShell) return el.parentElement!==sourceGroupBody && canEnterShell(st,parentShell);
    return true;
  });

  let bestEl = null;
  let bestDist = Infinity;
  for (const cand of candidates) {
    const r = cand.getBoundingClientRect();
    const dx = Math.max(r.left - clientX, 0, clientX - r.right);
    const dy = Math.max(r.top - clientY, 0, clientY - r.bottom);
    const d = Math.hypot(dx, dy);
    if (d < bestDist || (d === bestDist && bestEl?.contains(cand))) {
      bestDist = d;
      bestEl = cand;
    }
  }

  if (!bestEl || clientX < bounds.left - 12 || clientX > bounds.right + 12 ||
      clientY < bounds.top - 12 || clientY > bounds.bottom + 12) {
    clearProjection(st);
    st.dropTargetKey = null;
    st.dropMode = null;
    return;
  }

  const r = bestEl.getBoundingClientRect();
  const isListLikeRow = bestEl.parentElement.matches('.card-bullet-list, .card-textbox-body');
  const tbChild = bestEl.querySelector(':scope > .card-textbox-block[data-textbox-id]');
  const isContainerTarget = !!bestEl.querySelector(':scope > .card-container-block') || (!!tbChild && canEnterShell(st, tbChild));
  const mode=placementOnBlock(st,bestEl.dataset.innerBlock,r,clientX,clientY,isListLikeRow,isContainerTarget);
  st.dropTargetKey = bestEl.dataset.innerBlock;
  st.dropMode = mode;
  scheduleProjection(st, dest, [st.blockKey, st.dropTargetKey, mode], clientX, clientY);

}

function consumeDragClick() {
  const controller=new AbortController();
  const signal=controller.signal;
  window.addEventListener('click',event=>{
    if (event.detail) {event.preventDefault();event.stopImmediatePropagation();}
    controller.abort();
  },{capture:true,signal});
  window.addEventListener('pointerdown',()=>controller.abort(),{capture:true,signal});
  setTimeout(()=>controller.abort(),350);
}

// Only the floating copy moves on release. Text in the preview is already
// in its slot. Never scale it to a different line length or delay the edit.
function landPickup(ghost,cardId,key) {
  if(!ghost) return;
  if(!key || !ghost.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ghost.remove();return;
  }
  const card=$$('#nodes .node').find(el=>el.dataset.id===cardId);
  const target=card && projectionBlocks(card).find(el=>el.dataset.innerBlock===key);
  if(!target) {ghost.remove();return;}
  const from=ghost.getBoundingClientRect(),to=target.getBoundingClientRect();
  const dx=to.left-from.left,dy=to.top-from.top;
  // A radically reflowed text box fades out locally instead of flying
  // across the page. The real item is immediately available to grab again.
  const near=Math.hypot(dx,dy)<150 && Math.abs(from.width-to.width)<30;
  const move=near?'translate3d('+dx+'px,'+dy+'px,0) ':'';
  const pose=ghost.style.transform;
  const options={duration:near?135:90,easing:'cubic-bezier(.2,.7,.25,1)'};
  const motion=ghost.animate([{transform:pose,opacity:.96},
    {transform:move+pose,opacity:0}],options);
  target.animate?.([{opacity:.56},{opacity:1}],options);
  motion.finished.then(()=>ghost.remove(),()=>ghost.remove());
}

function finishInnerBlockDrag(cancel = false) {
  if (!innerBlockDrag) return;
  const st = innerBlockDrag;
  releasePickup(st);
  document.body.classList.remove('sweeping-text');
  innerBlockDrag = null;
  if(!cancel && st.active) settlePlacement(st);
  clearProjection(st);
  document.body.classList.remove('ls-cursor-grabbing');
  if (st.blockEl) st.blockEl.classList.remove('is-block-dragging-source');

  if(st.selecting) {
    if(cancel) window.getSelection()?.removeAllRanges();
    else {consumeDragClick();syncTextSelectionToolbar();}
    return;
  }
  if (!st.active) {
    if (!cancel && st.label?.isConnected) {
      placeCaretAtPoint(st.label,st.startX,st.startY);
      return;
    }
    if (!cancel && st.textHost?.isConnected) {
      activateCardText(st.textHost);
      placeCaretAtPoint(st.textHost,st.startX,st.startY);
      return;
    }
    if (!cancel && st.clickTextHost?.isConnected) {
      activateCardText(st.clickTextHost);
      setCaretOffset(st.clickTextHost,st.clickTextHost.textContent.length);
      return;
    }
    if (!cancel && st.textboxBody?.isConnected) {
      const editors=st.textboxBody.querySelectorAll('[data-textbox-editor]');
      const last=editors[editors.length-1];
      if (last) {
        activateCardText(last);
        setCaretOffset(last,last.textContent.length);
      } else {
        const target=node(st.nodeId);
        const tbBlk=target?.blocks?.find(b=>b.id===st.textboxBody.dataset.textboxBody && b.textBox);
        if (tbBlk) {
          pushHistory();
          const para=bulletRow({type:'text',text:'',done:false},'');
          target.blocks.push(para);
          tbBlk.children.push(para.id);
          focusCardBlock(target,para.id,0);
        }
      }
      return;
    }
    // Simple click without dragging on a Level-1 table -> enter Level 2 table mode and select clicked cell!
    if (!cancel && st.tableWrap && typeof enterTableMode === 'function') {
      enterTableMode(st.tableWrap, st.tableCell);
    }
    return;
  }
  consumeDragClick();
  if (cancel || !st.dropTargetKey || !st.dropMode) {
    st.ghost?.remove();
    render();
    return;
  }
  const toId=st.destination?.dataset.id || st.nodeId;
  const key=toId!==st.nodeId
    ? transferCardBlock(st.nodeId,toId,st.blockKey,st.dropTargetKey,st.dropMode)
    : applyBlockDropPlacement(st.nodeId,st.blockKey,st.dropTargetKey,st.dropMode) && st.blockKey;
  if(!key) render();
  landPickup(st.ghost,toId,key);
}

// ---------- 4b. Row Divider Resize + Image/Video/Textbox/Container Controls ----------
let hiddenImageFileInput = null;
let pendingImageTarget = null;
function triggerCardImageUpload(nodeId, blockId, field = 'src') {
  if (!hiddenImageFileInput) {
    hiddenImageFileInput = document.createElement('input');
    hiddenImageFileInput.type = 'file';
    hiddenImageFileInput.accept = 'image/*';
    hiddenImageFileInput.style.display = 'none';
    document.body.appendChild(hiddenImageFileInput);
    hiddenImageFileInput.addEventListener('change', () => {
      const file = hiddenImageFileInput.files && hiddenImageFileInput.files[0];
      const info = pendingImageTarget;
      pendingImageTarget = null;
      hiddenImageFileInput.value = '';
      if (!file || !info) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const clean = sanitizeImageSrc(reader.result);
          if (clean) updateCardCustomBlock(info.nodeId, info.blockId, { [info.field || 'src']: clean });
        }
      };
      reader.readAsDataURL(file);
    });
  }
  pendingImageTarget = { nodeId, blockId, field };
  hiddenImageFileInput.click();
}

function readDroppedImageToBlock(file, nodeId, blockId, field = 'src') {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    toast('Drop an image file (PNG, JPG, WebP, GIF, or SVG)');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      const clean = sanitizeImageSrc(reader.result);
      if (clean) updateCardCustomBlock(nodeId, blockId, { [field]: clean });
    }
  };
  reader.readAsDataURL(file);
}

$('#nodes').addEventListener('click', e => {
  const actBtn = e.target.closest('[data-blk-act]');
  if (!actBtn) return;
  if ((actBtn.dataset.blkAct === 'img-pick' || actBtn.dataset.blkAct === 'cw-img-pick') && e.target.closest('[data-stop-img-pick]')) return;
  e.stopPropagation();
  const act = actBtn.dataset.blkAct;
  const nodeId = actBtn.dataset.blkNode;
  const blockId = actBtn.dataset.blkId;
  const field = actBtn.dataset.blkField || 'posterSrc';
  const target = node(nodeId);
  if (!target || !Array.isArray(target.blocks)) return;
  const blk = target.blocks.find(b => b.id === blockId);
  if (!blk) return;

  if (act === 'img-pick') {
    triggerCardImageUpload(nodeId, blockId, 'src');
  } else if (act === 'img-url') {
    const inp = actBtn.closest('.card-media-block')?.querySelector(`[data-img-url-input="${blockId}"]`);
    const url = sanitizeImageSrc(inp ? inp.value.trim() : '');
    if (url) updateCardCustomBlock(nodeId, blockId, { src: url });
    else toast('Paste a valid http(s) image URL');
  } else if (act === 'cw-img-pick') {
    triggerCardImageUpload(nodeId, blockId, field);
  } else if (act === 'cw-img-url') {
    const inp = actBtn.closest('.cw-img-url-bar')?.querySelector(`[data-cw-img-url="${blockId}"]`);
    const url = sanitizeImageSrc(inp ? inp.value.trim() : '');
    if (url) updateCardCustomBlock(nodeId, blockId, { [field]: url });
    else toast('Paste a valid http(s) image URL');
  } else if (act === 'cw-img-clear') {
    updateCardCustomBlock(nodeId, blockId, { [field]: '' });
  } else if (act === 'vid-embed') {
    const inp = actBtn.closest('.card-media-block')?.querySelector(`[data-vid-url-input="${blockId}"]`);
    const raw = inp ? inp.value.trim() : '';
    const parsed = parseVideoEmbedUrl(raw);
    if (parsed) {
      updateCardCustomBlock(nodeId, blockId, { url: raw, embedUrl: parsed.embedUrl, isDirectVideo: parsed.isDirectVideo });
    } else {
      toast('Paste a valid YouTube, Vimeo, or MP4 video link');
    }
  } else if (act === 'vid-clear') {
    updateCardCustomBlock(nodeId, blockId, { embedUrl: '', isDirectVideo: false });
  } else if (act === 'tb-overflow') {
    updateCardCustomBlock(nodeId, blockId, { overflow: blk.overflow === 'scroll' ? 'grow' : 'scroll' });
  } else if (act === 'ctr-flow') {
    if (isBlockLockedByContainer(target, blockId, true)) {
      toast('Container is locked — unlock it to change layout');
      return;
    }
    updateCardCustomBlock(nodeId, blockId, { flow: blk.flow === 'horizontal' ? 'vertical' : 'horizontal' });
  } else if (act === 'ctr-lock') {
    const nextLocked = !blk.locked;
    updateCardCustomBlock(nodeId, blockId, { locked: nextLocked });
    toast(nextLocked ? 'Container layout locked' : 'Container layout unlocked');
  } else if (act === 'blk-style') {
    const isCtr = blk.kind === 'container' && !blk.textBox && !isListGroup(blk);
    selectStructuralTarget(nodeId, [blockId], isCtr ? 'container' : 'block');
    const appearBtn = $('#btn-struct-appear');
    if (appearBtn) openSubDropdownAnchored('block-appear-submenu', appearBtn);
  } else if (act === 'ctr-add-item') {
    addContainerChildItem(nodeId, blockId);
  } else if (act === 'ctr-collapse') {
    updateCardCustomBlock(nodeId, blockId, { collapsed: !blk.collapsed });
  } else if (act === 'blk-remove') {
    removeCardCustomBlock(nodeId, blockId);
  }
});

$('#nodes').addEventListener('dragover', e => {
  const dropZone = e.target.closest('[data-cw-img-drop], .card-media-block[data-custom-kind="image"] .card-media-placeholder, .card-media-block[data-custom-kind="image"] .card-media-frame');
  if (!dropZone) return;
  if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.add('is-dragover');
});

$('#nodes').addEventListener('dragleave', e => {
  const dropZone = e.target.closest('[data-cw-img-drop], .card-media-block[data-custom-kind="image"] .card-media-placeholder, .card-media-block[data-custom-kind="image"] .card-media-frame');
  if (!dropZone) return;
  if (dropZone.contains(e.relatedTarget)) return;
  dropZone.classList.remove('is-dragover');
});

$('#nodes').addEventListener('drop', e => {
  const dropZone = e.target.closest('[data-cw-img-drop], .card-media-block[data-custom-kind="image"] .card-media-placeholder, .card-media-block[data-custom-kind="image"] .card-media-frame');
  if (!dropZone) return;
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.remove('is-dragover');
  if (dropZone.hasAttribute('data-cw-img-drop')) {
    readDroppedImageToBlock(file, dropZone.dataset.blkNode, dropZone.dataset.blkId, dropZone.dataset.blkField || 'posterSrc');
  } else {
    const mediaBlk = dropZone.closest('.card-media-block[data-custom-kind="image"]');
    if (mediaBlk) readDroppedImageToBlock(file, mediaBlk.dataset.customNode, mediaBlk.dataset.customBlock, 'src');
  }
});

$('#nodes').addEventListener('keydown', e => {
  const cwImgInp = e.target.closest('[data-cw-img-url]');
  if (cwImgInp) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const btn = cwImgInp.closest('.cw-img-url-bar')?.querySelector('[data-blk-act="cw-img-url"]');
      if (btn) btn.click();
    }
    return;
  }
  const cwSlot = e.target.closest('.cw-img-slot[role="button"]');
  if (cwSlot && !e.target.closest('input, button') && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    e.stopPropagation();
    cwSlot.click();
    return;
  }
  const imgInp = e.target.closest('[data-img-url-input]');
  if (imgInp) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const btn = imgInp.closest('.card-video-form')?.querySelector('[data-blk-act="img-url"]');
      if (btn) btn.click();
    }
    return;
  }
  const vidInp = e.target.closest('[data-vid-url-input]');
  if (vidInp) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const btn = vidInp.closest('.card-video-form')?.querySelector('[data-blk-act="vid-embed"]');
      if (btn) btn.click();
    }
    return;
  }
  const tbEl = e.target.closest('[data-textbox-editor], [data-container-title], [data-container-badge]');
  if (tbEl) {
    e.stopPropagation();
    if ((tbEl.hasAttribute('data-container-title') || tbEl.hasAttribute('data-container-badge')) && e.key === 'Enter') {
      e.preventDefault();
      tbEl.blur();
    } else if (e.key === 'Escape') {
      tbEl.blur();
    }
  }
});

$('#nodes').addEventListener('input', e => {
  const tbEl = e.target.closest('[data-textbox-editor]');
  if (tbEl) {
    const target = node(tbEl.dataset.textboxNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === tbEl.dataset.textboxEditor) : null;
    if (blk) {
      if (!e.isComposing && !blk.paragraph && blk.kind==='textbox' && /^[-*•][\s\u00a0]$/.test(tbEl.textContent)) {
        tbEl.textContent='';
        startBulletAt(tbEl,0);
        return;
      }
      if (blk.paragraph) {
        const line = tbEl.closest('.note-line');
        blk.lineType = line.dataset.lineType;
        blk.done = line.dataset.done === '1';
      }
      blk.text = cardTextValue(tbEl);
      blk.html = blk.text.trim() ? cardInlineHTML(tbEl) : '';
      if (!blk.paragraph) tbEl.classList.toggle('has-text', Boolean(blk.text.trim()));
      const tbBody = tbEl.closest('.card-textbox-body');
      if (tbBody) {
        const tbBlk = target.blocks.find(b => b.id === tbBody.dataset.textboxBody);
        const childBlks = tbBlk ? (tbBlk.children || []).map(cid => target.blocks.find(b => b.id === cid)).filter(Boolean) : [];
        const anyText = childBlks.some(cb => cb.kind === 'container'
          ? (cb.children || []).some(gc => target.blocks.find(b => b.id === gc)?.text?.trim())
          : Boolean(cb.text && cb.text.trim()));
        const showPh = childBlks.length === 0 || (childBlks.length === 1 && childBlks[0].kind !== 'container' && !childBlks[0].text);
        tbBody.classList.toggle('has-text', anyText);
        tbBody.toggleAttribute('data-show-ph', showPh);
      }
      persist();
      syncLiveEditingCard(tbEl.closest('.node'));
    }
    return;
  }
  const ctrBadge = e.target.closest('[data-container-badge]');
  if (ctrBadge) {
    const target = node(ctrBadge.dataset.containerNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === ctrBadge.dataset.containerBadge) : null;
    if (blk) {
      blk.containerBadge = String(ctrBadge.textContent || '').replace(/\r?\n/g, '').trim().slice(0, 6);
      persist();
    }
    return;
  }
  const ctrTitle = e.target.closest('[data-container-title]');
  if (ctrTitle) {
    const target = node(ctrTitle.dataset.containerNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === ctrTitle.dataset.containerTitle) : null;
    if (blk) {
      blk.title = String(ctrTitle.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 36);
      persist();
    }
    return;
  }
  const cwField = e.target.closest('[data-cw-field]');
  if (cwField) {
    const target = node(cwField.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwField.dataset.cwBlk) : null;
    const key = cwField.dataset.cwField;
    if (blk && ['metaLeft', 'metaRight', 'dateVal', 'detail', 'posterText', 'weekTag'].includes(key)) {
      blk[key] = String(cwField.textContent || '').replace(/\r?\n/g, key === 'detail' ? '\n' : ' ').trim().slice(0, key === 'detail' ? 300 : 80);
      persist();
    }
    return;
  }
  const cwMeal = e.target.closest('[data-cw-meal-text]');
  if (cwMeal) {
    const target = node(cwMeal.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwMeal.dataset.cwBlk) : null;
    const mIdx = Number(cwMeal.dataset.cwMealText);
    if (blk && Array.isArray(blk.meals) && blk.meals[mIdx]) {
      blk.meals[mIdx].text = String(cwMeal.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 80);
      persist();
    }
    return;
  }
  const cwGoalTitle = e.target.closest('[data-cw-goal-title]');
  if (cwGoalTitle) {
    const target = node(cwGoalTitle.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwGoalTitle.dataset.cwBlk) : null;
    const gIdx = Number(cwGoalTitle.dataset.cwGoalTitle);
    if (blk && Array.isArray(blk.goals) && blk.goals[gIdx]) {
      blk.goals[gIdx].title = String(cwGoalTitle.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 40);
      persist();
    }
    return;
  }
  const cwGoalNotes = e.target.closest('[data-cw-goal-notes]');
  if (cwGoalNotes) {
    const target = node(cwGoalNotes.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwGoalNotes.dataset.cwBlk) : null;
    const gIdx = Number(cwGoalNotes.dataset.cwGoalNotes);
    if (blk && Array.isArray(blk.goals) && blk.goals[gIdx]) {
      blk.goals[gIdx].notes = String(cwGoalNotes.textContent || '').trim().slice(0, 140);
      persist();
    }
    return;
  }
  const cwDayMargin = e.target.closest('[data-cw-day-margin]');
  if (cwDayMargin) {
    const target = node(cwDayMargin.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwDayMargin.dataset.cwBlk) : null;
    const dIdx = Number(cwDayMargin.dataset.cwDayMargin);
    if (blk && Array.isArray(blk.days) && blk.days[dIdx]) {
      blk.days[dIdx].margin = String(cwDayMargin.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 16);
      persist();
    }
    return;
  }
  const cwDayText = e.target.closest('[data-cw-day-text]');
  if (cwDayText) {
    const target = node(cwDayText.dataset.cwNode);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === cwDayText.dataset.cwBlk) : null;
    const dIdx = Number(cwDayText.dataset.cwDayText);
    if (blk && Array.isArray(blk.days) && blk.days[dIdx]) {
      const clone = cwDayText.cloneNode(true);
      clone.querySelectorAll('.cw-week-day-lbl').forEach(el => el.remove());
      blk.days[dIdx].text = String(clone.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 120);
      persist();
    }
  }
});

$('#nodes').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const rowDiv = e.target.closest('[data-row-divider]');
  if (rowDiv) {
    e.preventDefault();
    e.stopPropagation();
    const rowEl = rowDiv.closest('.card-row-group');
    const target = node(rowDiv.dataset.rowNode);
    const rowObj = target && Array.isArray(target.rows) ? target.rows.find(r => r.id === rowDiv.dataset.rowDivider) : null;
    const colIdx = Number(rowDiv.dataset.colIdx);
    if (!rowEl || !rowObj || !rowObj.cols[colIdx] || !rowObj.cols[colIdx + 1]) return;
    rowDiv.classList.add('is-resizing');
    document.body.classList.add('ls-cursor-col-resize');
    rowDividerDrag = {
      rowEl,
      rowDiv,
      rowObj,
      colIdx,
      startX: e.clientX,
      rowW: Math.max(80, rowEl.getBoundingClientRect().width),
      origWeights: rowObj.cols.map(c => Number(c.weight) || 1),
      originalNodes: structuredClone(nodes),
      originalSettings: structuredClone(settings),
      changed: false
    };
    return;
  }

  const mediaRes = e.target.closest('[data-media-resize]');
  if (mediaRes) {
    e.preventDefault();
    e.stopPropagation();
    const blockId = mediaRes.dataset.mediaResize;
    const nodeId = mediaRes.dataset.mediaNode;
    const target = node(nodeId);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === blockId) : null;
    const blockWrap = mediaRes.closest('.card-media-block, .card-textbox-block');
    if (!blk || !blockWrap) return;
    document.body.classList.add('ls-cursor-ns-resize');
    mediaResizeDrag = {
      nodeId,
      blockId,
      blk,
      blockWrap,
      cardEl: mediaRes.closest('.node'),
      startY: e.clientY,
      origH: blk.height || (blk.kind === 'video' ? 132 : (blk.kind === 'image' ? 114 : 48)),
      originalNodes: structuredClone(nodes),
      originalSettings: structuredClone(settings),
      changed: false
    };
  }
});

// ---------- 5. Full Direct-Manipulation 4-Level Table Controller (Hover, Range Select, Col/Row Drag-Reorder, Resize) ----------
const tableCtrl = {
  enteredNodeId: null,
  enteredTableKey: null,
  sel: null, // { type: 'range'|'col'|'row', r0, c0, r1, c1, col, row }
  editCell: null, // { r, c }
  gesture: null // { kind: 'range'|'col-resize'|'row-resize'|'col-reorder'|'row-reorder', ... }
};

function findTableWrap(nodeId, tableKey = 'table') {
  if (!nodeId) return null;
  return document.querySelector(`.card-mini-table-wrap[data-mini-table="${CSS.escape(nodeId)}"][data-table-key="${CSS.escape(tableKey)}"]`);
}

function clearTableHoverHighlights(wrap) {
  if (!wrap) return;
  wrap.querySelectorAll('.ls-tbl-col-hover, .ls-tbl-row-hover').forEach(el => {
    el.classList.remove('ls-tbl-col-hover', 'ls-tbl-row-hover');
  });
}

function getTableMatrix(wrap) {
  const table = wrap ? wrap.querySelector('table.card-mini-table') : null;
  if (!table) return [];
  return Array.from(table.rows).map(tr => Array.from(tr.cells));
}

function exitCellEditMode() {
  if (!tableCtrl.editCell) return;
  const wrap = findTableWrap(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey);
  if (wrap) {
    wrap.querySelectorAll('[data-table-cell][contenteditable="true"]').forEach(c => {
      c.setAttribute('contenteditable', 'false');
      c.classList.remove('ls-tbl-cell-editing');
      c.blur();
    });
  }
  tableCtrl.editCell = null;
  if (wrap) syncTableOverlay(wrap);
}

function exitEnteredTable() {
  exitCellEditMode();
  const prevWrap = findTableWrap(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey);
  tableCtrl.enteredNodeId = null;
  tableCtrl.enteredTableKey = null;
  tableCtrl.sel = null;
  if (prevWrap) {
    prevWrap.classList.remove('is-table-entered');
    clearTableHoverHighlights(prevWrap);
    syncTableOverlay(prevWrap);
  }
}

function exitEnteredTableIfOutside(targetEl) {
  if (!tableCtrl.enteredNodeId) return;
  const curWrap = findTableWrap(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey);
  if (!curWrap || !targetEl || !curWrap.contains(targetEl)) {
    exitEnteredTable();
  }
}

function enterTableMode(wrap, initialCellEl = null) {
  if (!wrap) return;
  const nid = wrap.dataset.miniTable;
  const tkey = wrap.dataset.tableKey || 'table';
  if (tableCtrl.enteredNodeId !== nid || tableCtrl.enteredTableKey !== tkey) {
    exitEnteredTable();
    tableCtrl.enteredNodeId = nid;
    tableCtrl.enteredTableKey = tkey;
  }
  wrap.classList.add('is-table-entered');
  if (initialCellEl) {
    const r = Number(initialCellEl.dataset.row) || 0;
    const c = Number(initialCellEl.dataset.col) || 0;
    tableCtrl.sel = { type: 'range', r0: r, c0: c, r1: r, c1: c };
  } else if (!tableCtrl.sel) {
    tableCtrl.sel = { type: 'range', r0: 0, c0: 0, r1: 0, c1: 0 };
  }
  syncTableOverlay(wrap);
}

function beginTableCellEdit(wrap, r, c, seedChar = '') {
  if (!wrap) return;
  enterTableMode(wrap);
  exitCellEditMode();
  const matrix = getTableMatrix(wrap);
  const cell = matrix[r] && matrix[r][c];
  if (!cell) return;
  tableCtrl.sel = { type: 'range', r0: r, c0: c, r1: r, c1: c };
  tableCtrl.editCell = { r, c };
  cell.setAttribute('contenteditable', 'true');
  cell.classList.add('ls-tbl-cell-editing');
  if (seedChar) {
    cell.textContent = seedChar;
    const target = node(wrap.dataset.miniTable);
    const tbl = getNodeTableByKey(target, wrap.dataset.tableKey || 'table');
    if (tbl && tbl.rows[r]) {
      tbl.rows[r][c] = seedChar;
      persist();
    }
    focusEditable(cell, false);
  } else {
    focusEditable(cell, true);
  }
  syncTableOverlay(wrap);
}

function syncTableOverlay(wrap) {
  if (!wrap) return;
  const overlay = wrap.querySelector('[data-tbl-overlay]');
  const table = wrap.querySelector('table.card-mini-table');
  if (!overlay || !table) return;

  const nid = wrap.dataset.miniTable;
  const tkey = wrap.dataset.tableKey || 'table';
  const isEntered = tableCtrl.enteredNodeId === nid && tableCtrl.enteredTableKey === tkey;
  wrap.classList.toggle('is-table-entered', isEntered);

  const matrix = getTableMatrix(wrap);
  const rowCount = matrix.length;
  const colCount = rowCount ? matrix[0].length : 0;
  if (!rowCount || !colCount) { overlay.innerHTML = ''; return; }

  const wrapRect = wrap.getBoundingClientRect();
  const tblRect = table.getBoundingClientRect();
  if (tblRect.width < 10 || tblRect.height < 10) return;

  const scaleX = wrapRect.width / Math.max(1, wrap.offsetWidth);
  const scaleY = wrapRect.height / Math.max(1, wrap.offsetHeight);
  const toLocalX = px => (px - wrapRect.left) / Math.max(0.1, scaleX);
  const toLocalY = py => (py - wrapRect.top) / Math.max(0.1, scaleY);
  const tblTop = toLocalY(tblRect.top);
  const tblLeft = toLocalX(tblRect.left);
  const tblH = tblRect.height / Math.max(0.1, scaleY);
  const tblW = tblRect.width / Math.max(0.1, scaleX);

  // Clear old selection cell classes
  wrap.querySelectorAll('.ls-tbl-range-selected, .ls-tbl-col-selected, .ls-tbl-row-selected').forEach(el => {
    el.classList.remove('ls-tbl-range-selected', 'ls-tbl-col-selected', 'ls-tbl-row-selected');
  });

  const sel = isEntered ? tableCtrl.sel : null;
  let overlayHTML = '';

  // 1. Top Column Drag Handles (hover highlights column, click selects column, drag reorders column!)
  for (let c = 0; c < colCount; c++) {
    const cellRect = matrix[0][c].getBoundingClientRect();
    const cx = toLocalX(cellRect.left + cellRect.width / 2);
    const isSel = sel && sel.type === 'col' && sel.col === c;
    overlayHTML += `<button type="button" class="ls-tbl-col-handle${isSel ? ' is-selected' : ''}" data-tbl-col-handle="${c}" style="left:${(cx - 12).toFixed(1)}px;top:${(tblTop - 11).toFixed(1)}px;" title="Click to select column · Drag to reorder"><span class="ls-tbl-grip-dots"></span></button>`;
  }

  // 2. Left Row Drag Handles (hover highlights row, click selects row, drag reorders row!)
  for (let r = 0; r < rowCount; r++) {
    const cellRect = matrix[r][0].getBoundingClientRect();
    const cy = toLocalY(cellRect.top + cellRect.height / 2);
    const isSel = sel && sel.type === 'row' && sel.row === r;
    overlayHTML += `<button type="button" class="ls-tbl-row-handle${isSel ? ' is-selected' : ''}" data-tbl-row-handle="${r}" style="left:${(tblLeft - 12).toFixed(1)}px;top:${(cy - 10).toFixed(1)}px;" title="Click to select row · Drag to reorder"><span class="ls-tbl-grip-dots is-vert"></span></button>`;
  }

  // 3. Column Resizers (drag to resize, double-click to equalize)
  for (let c = 0; c < colCount - 1; c++) {
    const cellRect = matrix[0][c].getBoundingClientRect();
    const rx = toLocalX(cellRect.right);
    overlayHTML += `<div class="ls-tbl-col-resizer" data-tbl-col-resizer="${c}" style="left:${(rx - 5).toFixed(1)}px;top:${tblTop.toFixed(1)}px;height:${tblH.toFixed(1)}px;" title="Drag to resize column · Double-click to equalize"></div>`;
  }

  // 4. Row Resizers (drag to resize row height, double-click to reset)
  for (let r = 0; r < rowCount; r++) {
    const rowRect = matrix[r][0].getBoundingClientRect();
    const ry = toLocalY(rowRect.bottom);
    overlayHTML += `<div class="ls-tbl-row-resizer" data-tbl-row-resizer="${r}" style="left:${tblLeft.toFixed(1)}px;top:${(ry - 5).toFixed(1)}px;width:${tblW.toFixed(1)}px;" title="Drag to resize row · Double-click to reset"></div>`;
  }

  // 5. Cohesive Blue Selection Box for active cell / range / column / row
  if (sel) {
    let minR = 0, maxR = 0, minC = 0, maxC = 0;
    if (sel.type === 'col') {
      minR = 0; maxR = rowCount - 1; minC = Math.min(colCount - 1, sel.col); maxC = minC;
      for (let r = 0; r < rowCount; r++) matrix[r][minC]?.classList.add('ls-tbl-col-selected');
    } else if (sel.type === 'row') {
      minR = Math.min(rowCount - 1, sel.row); maxR = minR; minC = 0; maxC = colCount - 1;
      for (let c = 0; c < colCount; c++) matrix[minR][c]?.classList.add('ls-tbl-row-selected');
    } else {
      minR = Math.max(0, Math.min(rowCount - 1, Math.min(sel.r0, sel.r1)));
      maxR = Math.max(0, Math.min(rowCount - 1, Math.max(sel.r0, sel.r1)));
      minC = Math.max(0, Math.min(colCount - 1, Math.min(sel.c0, sel.c1)));
      maxC = Math.max(0, Math.min(colCount - 1, Math.max(sel.c0, sel.c1)));
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (!(tableCtrl.editCell && tableCtrl.editCell.r === r && tableCtrl.editCell.c === c)) {
            matrix[r][c]?.classList.add('ls-tbl-range-selected');
          }
        }
      }
    }
    const tl = matrix[minR][minC]?.getBoundingClientRect();
    const br = matrix[maxR][maxC]?.getBoundingClientRect();
    if (tl && br) {
      const bx = toLocalX(tl.left);
      const by = toLocalY(tl.top);
      const bw = (br.right - tl.left) / Math.max(0.1, scaleX);
      const bh = (br.bottom - tl.top) / Math.max(0.1, scaleY);
      const editCls = tableCtrl.editCell ? ' is-editing' : '';
      overlayHTML += `<div class="ls-tbl-selection-box${editCls}" style="left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px;width:${bw.toFixed(1)}px;height:${bh.toFixed(1)}px;"></div>`;
    }
  }

  overlay.innerHTML = overlayHTML;
}

function syncAllTableOverlays() {
  $$('#nodes .card-mini-table-wrap').forEach(w => syncTableOverlay(w));
}

// Column & Row Grip Hover Highlighting
$('#nodes').addEventListener('pointerover', e => {
  const colHandle = e.target.closest('.ls-tbl-col-handle');
  if (colHandle) {
    const wrap = colHandle.closest('.card-mini-table-wrap');
    clearTableHoverHighlights(wrap);
    const col = Number(colHandle.dataset.tblColHandle);
    getTableMatrix(wrap).forEach(row => row[col]?.classList.add('ls-tbl-col-hover'));
    return;
  }
  const rowHandle = e.target.closest('.ls-tbl-row-handle');
  if (rowHandle) {
    const wrap = rowHandle.closest('.card-mini-table-wrap');
    clearTableHoverHighlights(wrap);
    const r = Number(rowHandle.dataset.tblRowHandle);
    const matrix = getTableMatrix(wrap);
    if (matrix[r]) matrix[r].forEach(cell => cell.classList.add('ls-tbl-row-hover'));
  }
});

$('#nodes').addEventListener('pointerout', e => {
  const handle = e.target.closest('.ls-tbl-col-handle, .ls-tbl-row-handle');
  if (handle && !handle.contains(e.relatedTarget)) {
    clearTableHoverHighlights(handle.closest('.card-mini-table-wrap'));
  }
});

// Table Level-2 & Level-3 Pointer Interactions (Cell Range Select, Col/Row Reorder, Col/Row Resize)
$('#nodes').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const wrap = e.target.closest('.card-mini-table-wrap');
  if (!wrap) return;
  const nodeId = wrap.dataset.miniTable;
  const tableKey = wrap.dataset.tableKey || 'table';
  const target = node(nodeId);
  const tbl = getNodeTableByKey(target, tableKey);
  if (!tbl) return;

  // 1. Column Resizer
  const colRes = e.target.closest('.ls-tbl-col-resizer');
  if (colRes) {
    e.preventDefault();
    e.stopPropagation();
    const colIdx = Number(colRes.dataset.tblColResizer);
    const tableEl = wrap.querySelector('table.card-mini-table');
    const tblRect = tableEl.getBoundingClientRect();
    const widths = [...(tbl.colWidths || Array.from({ length: tbl.rows[0].length }, () => 100 / tbl.rows[0].length))];
    colRes.classList.add('is-resizing');
    document.body.classList.add('ls-cursor-col-resize');
    tableCtrl.gesture = {
      kind: 'col-resize',
      nodeId, tableKey, wrap, tableEl, colIdx,
      resizerEl: colRes,
      tableW: Math.max(80, tblRect.width),
      startX: e.clientX,
      origWidths: widths,
      originalNodes: structuredClone(nodes),
      originalSettings: structuredClone(settings),
      changed: false
    };
    return;
  }

  // 2. Row Resizer
  const rowRes = e.target.closest('.ls-tbl-row-resizer');
  if (rowRes) {
    e.preventDefault();
    e.stopPropagation();
    const rowIdx = Number(rowRes.dataset.tblRowResizer);
    const tableEl = wrap.querySelector('table.card-mini-table');
    const tr = tableEl.rows[rowIdx];
    if (!tr) return;
    rowRes.classList.add('is-resizing');
    document.body.classList.add('ls-cursor-row-resize');
    tableCtrl.gesture = {
      kind: 'row-resize',
      nodeId, tableKey, wrap, tableEl, tr, rowIdx,
      resizerEl: rowRes,
      startY: e.clientY,
      origH: Math.round(tr.getBoundingClientRect().height / Math.max(0.25, zoom)),
      originalNodes: structuredClone(nodes),
      originalSettings: structuredClone(settings),
      changed: false
    };
    return;
  }

  // 3. Column Handle (click selects column, drag reorders column with lifted preview!)
  const colHandle = e.target.closest('.ls-tbl-col-handle');
  if (colHandle) {
    e.preventDefault();
    e.stopPropagation();
    const colIdx = Number(colHandle.dataset.tblColHandle);
    enterTableMode(wrap);
    exitCellEditMode();
    tableCtrl.sel = { type: 'col', col: colIdx };
    syncTableOverlay(wrap);
    const matrix = getTableMatrix(wrap);
    const colRects = matrix[0].map(cell => cell.getBoundingClientRect());
    tableCtrl.gesture = {
      kind: 'col-reorder',
      nodeId, tableKey, wrap, fromIdx: colIdx, toIdx: colIdx,
      startX: e.clientX, startY: e.clientY, active: false,
      colRects, tblRect: wrap.querySelector('table').getBoundingClientRect(),
      layer: null, strip: null, slot: null
    };
    return;
  }

  // 4. Row Handle (click selects row, drag reorders row with lifted preview!)
  const rowHandle = e.target.closest('.ls-tbl-row-handle');
  if (rowHandle) {
    e.preventDefault();
    e.stopPropagation();
    const rowIdx = Number(rowHandle.dataset.tblRowHandle);
    enterTableMode(wrap);
    exitCellEditMode();
    tableCtrl.sel = { type: 'row', row: rowIdx };
    syncTableOverlay(wrap);
    const matrix = getTableMatrix(wrap);
    const rowRects = matrix.map(row => row[0].getBoundingClientRect());
    tableCtrl.gesture = {
      kind: 'row-reorder',
      nodeId, tableKey, wrap, fromIdx: rowIdx, toIdx: rowIdx,
      startX: e.clientX, startY: e.clientY, active: false,
      rowRects, tblRect: wrap.querySelector('table').getBoundingClientRect(),
      layer: null, strip: null, slot: null
    };
    return;
  }

  // 5. Cell Pointerdown inside an ENTERED table -> click selects cell, drag selects multi-cell range!
  const cell = e.target.closest('[data-table-cell]');
  if (cell && wrap.classList.contains('is-table-entered')) {
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    // If clicking the cell currently in Level-3 edit mode, let native text caret/selection work
    if (tableCtrl.editCell && tableCtrl.editCell.r === r && tableCtrl.editCell.c === c) {
      e.stopPropagation();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    exitCellEditMode();
    if (e.shiftKey && tableCtrl.sel && tableCtrl.sel.type === 'range') {
      tableCtrl.sel.r1 = r;
      tableCtrl.sel.c1 = c;
    } else {
      tableCtrl.sel = { type: 'range', r0: r, c0: c, r1: r, c1: c };
    }
    syncTableOverlay(wrap);
    tableCtrl.gesture = { kind: 'range', wrap, nodeId, tableKey, anchorR: r, anchorC: c };
  }
});

// Double-click cell -> Level 3 editing; double-click col/row resizer -> equalize/reset
$('#nodes').addEventListener('dblclick', e => {
  const colRes = e.target.closest('.ls-tbl-col-resizer');
  if (colRes) {
    e.stopPropagation();
    const wrap = colRes.closest('.card-mini-table-wrap');
    if (wrap) mutateCardTable(wrap.dataset.miniTable, wrap.dataset.tableKey || 'table', 'equalize-cols');
    return;
  }
  const rowRes = e.target.closest('.ls-tbl-row-resizer');
  if (rowRes) {
    e.stopPropagation();
    const wrap = rowRes.closest('.card-mini-table-wrap');
    if (wrap) mutateCardTable(wrap.dataset.miniTable, wrap.dataset.tableKey || 'table', 'reset-row-height', { row: Number(rowRes.dataset.tblRowResizer) });
    return;
  }
  const cell = e.target.closest('[data-table-cell]');
  if (cell) {
    e.stopPropagation();
    e.preventDefault();
    const wrap = cell.closest('.card-mini-table-wrap');
    if (wrap) beginTableCellEdit(wrap, Number(cell.dataset.row), Number(cell.dataset.col));
  }
}, true);

// Level-3 cell input persistence
$('#nodes').addEventListener('input', e => {
  const cell = e.target.closest('[data-table-cell]');
  if (!cell) return;
  const target = node(cell.dataset.tableCell);
  const tbl = getNodeTableByKey(target, cell.dataset.tableKey || 'table');
  const r = Number(cell.dataset.row);
  const c = Number(cell.dataset.col);
  if (tbl && tbl.rows[r]) {
    tbl.rows[r][c] = String(cell.textContent || '');
    persist();
    syncLiveEditingCard(cell.closest('.node'));
    const wrap = cell.closest('.card-mini-table-wrap');
    if (wrap) syncTableOverlay(wrap);
  }
});

// Level-3 & Level-2 Keyboard Handling
$('#nodes').addEventListener('keydown', e => {
  const cell = e.target.closest('[data-table-cell]');
  if (!cell) return;
  e.stopPropagation();
  const wrap = cell.closest('.card-mini-table-wrap');
  const nodeId = cell.dataset.tableCell;
  const tableKey = cell.dataset.tableKey || 'table';
  const r = Number(cell.dataset.row);
  const c = Number(cell.dataset.col);
  const target = node(nodeId);
  const tbl = getNodeTableByKey(target, tableKey);
  if (!tbl) return;

  if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
    e.preventDefault();
    const rows = tbl.rows.length;
    const cols = tbl.rows[0].length;
    const flatIdx = r * cols + c;
    const delta = e.key === 'Tab' && e.shiftKey ? -1 : 1;
    const nextIdx = flatIdx + delta;
    if (nextIdx >= 0 && nextIdx < rows * cols) {
      beginTableCellEdit(wrap, Math.floor(nextIdx / cols), nextIdx % cols);
    } else if (nextIdx >= rows * cols && rows < 10) {
      mutateCardTable(nodeId, tableKey, 'add-row');
      const newWrap = findTableWrap(nodeId, tableKey);
      if (newWrap) beginTableCellEdit(newWrap, rows, 0);
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    exitCellEditMode();
  }
});

window.addEventListener('keydown', e => {
  if (!tableCtrl.enteredNodeId || tableCtrl.editCell) return;
  if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.isContentEditable)) return;
  const wrap = findTableWrap(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey);
  const target = node(tableCtrl.enteredNodeId);
  const tbl = getNodeTableByKey(target, tableCtrl.enteredTableKey);
  if (!wrap || !tbl) { exitEnteredTable(); return; }

  const rows = tbl.rows.length;
  const cols = tbl.rows[0].length;
  const sel = tableCtrl.sel;

  if (e.key === 'Escape') {
    e.preventDefault();
    exitEnteredTable();
    return;
  }
  if ((e.key === 'Backspace' || e.key === 'Delete') && sel) {
    e.preventDefault();
    if (sel.type === 'col' && cols > 1) {
      mutateCardTable(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey, 'delete-col', { col: sel.col });
      tableCtrl.sel = { type: 'col', col: Math.min(cols - 2, sel.col) };
      syncAllTableOverlays();
    } else if (sel.type === 'row' && rows > 1) {
      mutateCardTable(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey, 'delete-row', { row: sel.row });
      tableCtrl.sel = { type: 'row', row: Math.min(rows - 2, sel.row) };
      syncAllTableOverlays();
    } else if (sel.type === 'range') {
      const cells = [];
      for (let r = Math.min(sel.r0, sel.r1); r <= Math.max(sel.r0, sel.r1); r++) {
        for (let c = Math.min(sel.c0, sel.c1); c <= Math.max(sel.c0, sel.c1); c++) cells.push({ r, c });
      }
      mutateCardTable(tableCtrl.enteredNodeId, tableCtrl.enteredTableKey, 'clear-cells', { cells });
      syncAllTableOverlays();
    }
    return;
  }
  if (sel && sel.type === 'range') {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
      e.preventDefault();
      let nr = sel.r1, nc = sel.c1;
      if (e.key === 'ArrowUp') nr = Math.max(0, nr - 1);
      else if (e.key === 'ArrowDown') nr = Math.min(rows - 1, nr + 1);
      else if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) nc = Math.max(0, nc - 1);
      else if (e.key === 'ArrowRight' || e.key === 'Tab') nc = Math.min(cols - 1, nc + 1);
      tableCtrl.sel = e.shiftKey && e.key !== 'Tab'
        ? { type: 'range', r0: sel.r0, c0: sel.c0, r1: nr, c1: nc }
        : { type: 'range', r0: nr, c0: nc, r1: nr, c1: nc };
      syncTableOverlay(wrap);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      beginTableCellEdit(wrap, sel.r0, sel.c0);
      return;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      beginTableCellEdit(wrap, sel.r0, sel.c0, e.key);
    }
  }
});

$('#nodes').addEventListener('click', e => {
  const tblBtn = e.target.closest('[data-tbl-act]');
  if (!tblBtn) return;
  e.stopPropagation();
  const nid = tblBtn.dataset.tblNode;
  const tkey = tblBtn.dataset.tableKey || 'table';
  const act = tblBtn.dataset.tblAct;
  if (act === 'remove' && tableCtrl.enteredNodeId === nid && tableCtrl.enteredTableKey === tkey) {
    exitEnteredTable();
  }
  mutateCardTable(nid, tkey, act);
});

function buildTableReorderPreview(g) {
  const layer = document.createElement('div');
  layer.className = 'ls-tbl-reorder-layer';
  layer.style.left = `${g.tblRect.left}px`;
  layer.style.top = `${g.tblRect.top}px`;
  layer.style.width = `${g.tblRect.width}px`;
  layer.style.height = `${g.tblRect.height}px`;

  const slot = document.createElement('div');
  slot.className = 'ls-tbl-reorder-slot';
  const strip = document.createElement('div');
  strip.className = 'ls-tbl-reorder-strip';

  const matrix = getTableMatrix(g.wrap);
  if (g.kind === 'col-reorder') {
    const r0 = g.colRects[g.fromIdx];
    slot.style.top = '0px';
    slot.style.height = `${g.tblRect.height}px`;
    slot.style.width = `${r0.width}px`;
    slot.style.transform = `translate3d(${(r0.left - g.tblRect.left).toFixed(1)}px, 0, 0)`;

    strip.style.top = '-3px';
    strip.style.width = `${r0.width}px`;
    strip.style.height = `${g.tblRect.height}px`;
    strip.innerHTML = matrix.map(row => `<div style="padding:4px 6px;border-bottom:1px solid rgba(15,17,21,0.1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(row[g.fromIdx]?.textContent || '')}</div>`).join('');
  } else {
    const r0 = g.rowRects[g.fromIdx];
    slot.style.left = '0px';
    slot.style.width = `${g.tblRect.width}px`;
    slot.style.height = `${r0.height}px`;
    slot.style.transform = `translate3d(0, ${(r0.top - g.tblRect.top).toFixed(1)}px, 0)`;

    strip.style.left = '-3px';
    strip.style.width = `${g.tblRect.width}px`;
    strip.style.height = `${r0.height}px`;
    strip.style.display = 'flex';
    strip.innerHTML = (matrix[g.fromIdx] || []).map(cell => `<div style="flex:1;padding:4px 6px;border-right:1px solid rgba(15,17,21,0.1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(cell.textContent || '')}</div>`).join('');
  }
  layer.appendChild(slot);
  layer.appendChild(strip);
  document.body.appendChild(layer);
  g.layer = layer;
  g.slot = slot;
  g.strip = strip;
}

// Unified window pointermove / pointerup coordination for all direct-manipulation controllers
window.addEventListener('pointermove', e => {
  if (rowDividerDrag) {
    const st = rowDividerDrag;
    const dxRatio = (e.clientX - st.startX) / st.rowW;
    const totalW = st.origWeights.reduce((a, b) => a + b, 0);
    const pairSum = st.origWeights[st.colIdx] + st.origWeights[st.colIdx + 1];
    const delta = dxRatio * totalW;
    const minW = Math.max(0.28, pairSum * 0.2);
    const nextL = Math.max(minW, Math.min(pairSum - minW, st.origWeights[st.colIdx] + delta));
    const nextR = pairSum - nextL;
    st.rowObj.cols[st.colIdx].weight = Math.round(nextL * 100) / 100;
    st.rowObj.cols[st.colIdx + 1].weight = Math.round(nextR * 100) / 100;
    st.changed = true;
    const colEls = st.rowEl.querySelectorAll(':scope > .card-row-col');
    if (colEls[st.colIdx]) colEls[st.colIdx].style.flex = `${st.rowObj.cols[st.colIdx].weight} 1 0%`;
    if (colEls[st.colIdx + 1]) colEls[st.colIdx + 1].style.flex = `${st.rowObj.cols[st.colIdx + 1].weight} 1 0%`;
    syncAllTableOverlays();
    return;
  }

  if (mediaResizeDrag) {
    const st = mediaResizeDrag;
    const dy = (e.clientY - st.startY) / Math.max(0.25, zoom);
    const minH = st.blk.kind === 'heading' ? 28 : ((st.blk.kind === 'textbox' || st.blk.textBox) ? 34 : 56);
    const nextH = Math.max(minH, Math.min(340, Math.round(st.origH + dy)));
    st.blk.height = nextH;
    st.changed = true;
    st.blockWrap.style.setProperty((st.blk.kind === 'textbox' || st.blk.textBox || st.blk.kind === 'heading') ? '--tb-h' : '--media-h', `${nextH}px`);
    if (st.cardEl) syncLiveEditingCard(st.cardEl);
    return;
  }

  if (tableCtrl.gesture) {
    const g = tableCtrl.gesture;
    if (g.kind === 'range') {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const hitCell = el && el.closest ? el.closest('[data-table-cell]') : null;
      if (hitCell && hitCell.closest('.card-mini-table-wrap') === g.wrap) {
        const r = Number(hitCell.dataset.row);
        const c = Number(hitCell.dataset.col);
        if (tableCtrl.sel && (tableCtrl.sel.r1 !== r || tableCtrl.sel.c1 !== c)) {
          tableCtrl.sel.r1 = r;
          tableCtrl.sel.c1 = c;
          syncTableOverlay(g.wrap);
        }
      }
      return;
    }
    if (g.kind === 'col-resize') {
      const target = node(g.nodeId);
      const tbl = getNodeTableByKey(target, g.tableKey);
      if (!tbl) return;
      const dxPct = ((e.clientX - g.startX) / g.tableW) * 100;
      const pairSum = g.origWidths[g.colIdx] + g.origWidths[g.colIdx + 1];
      const minW = 14;
      const nextL = Math.max(minW, Math.min(pairSum - minW, g.origWidths[g.colIdx] + dxPct));
      const nextR = pairSum - nextL;
      const nextW = [...g.origWidths];
      nextW[g.colIdx] = Math.round(nextL * 10) / 10;
      nextW[g.colIdx + 1] = Math.round(nextR * 10) / 10;
      tbl.colWidths = nextW;
      g.changed = true;
      const cols = g.tableEl.querySelectorAll('colgroup col');
      if (cols[g.colIdx]) cols[g.colIdx].style.width = `${nextW[g.colIdx]}%`;
      if (cols[g.colIdx + 1]) cols[g.colIdx + 1].style.width = `${nextW[g.colIdx + 1]}%`;
      syncTableOverlay(g.wrap);
      return;
    }
    if (g.kind === 'row-resize') {
      const target = node(g.nodeId);
      const tbl = getNodeTableByKey(target, g.tableKey);
      if (!tbl) return;
      const dy = (e.clientY - g.startY) / Math.max(0.25, zoom);
      const nextH = Math.max(20, Math.min(180, Math.round(g.origH + dy)));
      tbl.rowHeights = tbl.rowHeights || tbl.rows.map(() => null);
      tbl.rowHeights[g.rowIdx] = nextH;
      g.tr.style.height = `${nextH}px`;
      g.changed = true;
      syncTableOverlay(g.wrap);
      syncLiveEditingCard(g.wrap.closest('.node'));
      return;
    }
    if (g.kind === 'col-reorder') {
      if (!g.active && Math.abs(e.clientX - g.startX) > 6) {
        g.active = true;
        document.body.classList.add('ls-cursor-grabbing');
        buildTableReorderPreview(g);
      }
      if (g.active && g.strip && g.slot) {
        const w = g.colRects[g.fromIdx].width;
        const localX = Math.max(-10, Math.min(g.tblRect.width - w + 10, e.clientX - g.tblRect.left - w / 2));
        g.strip.style.transform = `translate3d(${localX.toFixed(1)}px, 0, 0) scale(1.02)`;
        let targetIdx = g.fromIdx;
        for (let i = 0; i < g.colRects.length; i++) {
          const mid = g.colRects[i].left + g.colRects[i].width / 2;
          if (e.clientX < mid) { targetIdx = i; break; }
          targetIdx = i;
        }
        g.toIdx = targetIdx;
        const slotLeft = g.colRects[targetIdx].left - g.tblRect.left;
        g.slot.style.transform = `translate3d(${slotLeft.toFixed(1)}px, 0, 0)`;
      }
      return;
    }
    if (g.kind === 'row-reorder') {
      if (!g.active && Math.abs(e.clientY - g.startY) > 6) {
        g.active = true;
        document.body.classList.add('ls-cursor-grabbing');
        buildTableReorderPreview(g);
      }
      if (g.active && g.strip && g.slot) {
        const h = g.rowRects[g.fromIdx].height;
        const localY = Math.max(-10, Math.min(g.tblRect.height - h + 10, e.clientY - g.tblRect.top - h / 2));
        g.strip.style.transform = `translate3d(0, ${localY.toFixed(1)}px, 0) scale(1.02)`;
        let targetIdx = g.fromIdx;
        for (let i = 0; i < g.rowRects.length; i++) {
          const mid = g.rowRects[i].top + g.rowRects[i].height / 2;
          if (e.clientY < mid) { targetIdx = i; break; }
          targetIdx = i;
        }
        g.toIdx = targetIdx;
        const slotTop = g.rowRects[targetIdx].top - g.tblRect.top;
        g.slot.style.transform = `translate3d(0, ${slotTop.toFixed(1)}px, 0)`;
      }
      return;
    }
  }

  if (libDragState) {
    const st = libDragState;
    const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    if (!st.active && dist > 5) {
      st.active = true;
      closeOverlays();
      hideTextSelectionToolbar();
      positionFloatBar();
      document.body.classList.add('ls-cursor-grabbing');
      const g = document.createElement('div');
      if (st.spec && st.spec.kind === 'connector') {
        g.className = 'lib-drag-ghost is-conn-ghost';
        const iconHTML = st.spec.isPiece
          ? (st.spec.ghostIconHTML || '')
          : connectorPreviewSVG(st.spec.connector, { w: 44, h: 18, compact: true, onDark: true });
        g.innerHTML = `${iconHTML}<span class="conn-ghost-lbl">${escapeHTML(st.spec.label || 'Connector')}</span>`;
      } else {
        g.className = 'lib-drag-ghost';
        g.textContent = st.spec.label || 'Element';
      }
      document.body.appendChild(g);
      st.ghost = g;
    }
    if (st.active && st.ghost) {
      st.ghost.style.transform = `translate3d(${(e.clientX + 12).toFixed(1)}px, ${(e.clientY - 14).toFixed(1)}px, 0)`;
      updateLibraryTarget(st,e.clientX,e.clientY);
    }
    return;
  }

  if (attachmentDrag) {
    const st = attachmentDrag;
    const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    if (!st.active && dist > 5) {
      if (st.holdTimer) { clearTimeout(st.holdTimer); st.holdTimer = 0; }
      activateAttachmentSnapDrag(st);
    }
    if (st.active) {
      updateAttachmentSnapPreview(st, e.clientX, e.clientY);
    }
    return;
  }

  if (innerBlockDrag) {
    const st = innerBlockDrag;
    if (e.pointerId!==st.pointerId) return;
    resolveBlockMotion(st,e);
    if (st.active) {
      updateInnerBlockReorder(st, e.clientX, e.clientY);
    }
  }
});

function finishTableGesture(cancel = false) {
  const g = tableCtrl.gesture;
  if (!g) return;
  tableCtrl.gesture = null;
  document.body.classList.remove('ls-cursor-col-resize', 'ls-cursor-row-resize', 'ls-cursor-grabbing');
  if (g.resizerEl) g.resizerEl.classList.remove('is-resizing');
  if (g.layer) g.layer.remove();

  if (cancel) {
    if (g.changed && g.originalNodes) {
      nodes = g.originalNodes;
      render();
    }
    return;
  }
  if ((g.kind === 'col-resize' || g.kind === 'row-resize') && g.changed) {
    pushHistory({ nodes: g.originalNodes, settings: g.originalSettings });
    persist();
    syncTableOverlay(g.wrap);
  } else if (g.kind === 'col-reorder' && g.active && g.fromIdx !== g.toIdx) {
    mutateCardTable(g.nodeId, g.tableKey, 'reorder-col', { from: g.fromIdx, to: g.toIdx });
    tableCtrl.sel = { type: 'col', col: g.toIdx };
    syncAllTableOverlays();
  } else if (g.kind === 'row-reorder' && g.active && g.fromIdx !== g.toIdx) {
    mutateCardTable(g.nodeId, g.tableKey, 'reorder-row', { from: g.fromIdx, to: g.toIdx });
    tableCtrl.sel = { type: 'row', row: g.toIdx };
    syncAllTableOverlays();
  }
}

window.addEventListener('pointerup', e => {
  if (innerBlockDrag && e.pointerId!==innerBlockDrag.pointerId) return;
  if (rowDividerDrag) {
    const st = rowDividerDrag;
    rowDividerDrag = null;
    if (st.rowDiv) st.rowDiv.classList.remove('is-resizing');
    document.body.classList.remove('ls-cursor-col-resize');
    if (st.changed) {
      pushHistory({ nodes: st.originalNodes, settings: st.originalSettings });
      persist();
    }
  }
  if (mediaResizeDrag) {
    const st = mediaResizeDrag;
    mediaResizeDrag = null;
    document.body.classList.remove('ls-cursor-ns-resize');
    if (st.changed) {
      pushHistory({ nodes: st.originalNodes, settings: st.originalSettings });
      persist();
    }
  }
  finishTableGesture(false);
  if(libDragState?.active) updateLibraryTarget(libDragState,e.clientX,e.clientY);
  finishLibDrag(false);
  finishAttachmentSnapDrag(false);
  if(innerBlockDrag && !innerBlockDrag.active) resolveBlockMotion(innerBlockDrag,e);
  if (innerBlockDrag?.active) updateInnerBlockReorder(innerBlockDrag,e.clientX,e.clientY);
  finishInnerBlockDrag(false);
});

function cancelCardInteractions() {
  clearPickupDepth();
  clearHoverUnder();
  const resizing = rowDividerDrag || mediaResizeDrag;
  if (rowDividerDrag) {
    if (rowDividerDrag.rowDiv) rowDividerDrag.rowDiv.classList.remove('is-resizing');
    rowDividerDrag = null;
    document.body.classList.remove('ls-cursor-col-resize');
  }
  if (mediaResizeDrag) {
    mediaResizeDrag = null;
    document.body.classList.remove('ls-cursor-ns-resize');
  }
  finishTableGesture(true);
  finishLibDrag(true);
  finishAttachmentSnapDrag(true);
  finishInnerBlockDrag(true);
  if (resizing?.changed) {
    nodes = resizing.originalNodes;
    layout();
    render();
  }
}
window.addEventListener('pointercancel', cancelCardInteractions);
window.addEventListener('blur', cancelCardInteractions);


loadUserLibrary();
loadFontLib();
loadLibrary();
layout();
render();
fitView();
