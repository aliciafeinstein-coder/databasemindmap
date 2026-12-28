// IMPORTANT: Before modifying drag preview, hit-testing, height measurement,
// or Page text-line pickup behavior, read /DRAG_PREVIEW_INVARIANTS.md.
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
  const list=row?.parentElement?.closest(GROUP_SHELL_SELECTOR) || row?.closest('.node-body') || null;
  // Every inner block inside a card or nested group is a full-width target for drill-through.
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
  const n = node(card.dataset.id);
  const canMove = n && (isFreeformMode() || n.parent != null);
  return block?.dataset.innerBlock==='head' && canMove &&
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
  return String(copy.textContent || '').replace(/[\u200B\uFEFF]/g, '');
}
function extractActiveInlineFormatting(host, range = null) {
  if (!host) return null;
  const fmt = {};
  let activeRange = range;
  if (!activeRange && typeof window !== 'undefined' && window.getSelection) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && host.contains(sel.getRangeAt(0).startContainer)) {
      activeRange = sel.getRangeAt(0);
    }
  }
  const collectFromChain = (leafEl) => {
    let cur = leafEl && leafEl.nodeType === 1 ? leafEl : leafEl?.parentElement;
    while (cur && cur !== host && host.contains(cur)) {
      const tag = cur.tagName;
      if ((tag === 'B' || tag === 'STRONG') && !fmt.bold) fmt.bold = true;
      if ((tag === 'I' || tag === 'EM') && !fmt.italic) fmt.italic = true;
      if (tag === 'U' && !fmt.underline) fmt.underline = true;
      if ((tag === 'S' || tag === 'STRIKE' || tag === 'DEL') && !fmt.strike) fmt.strike = true;
      if (tag === 'MARK' && !fmt.backgroundColor) fmt.backgroundColor = cur.style?.backgroundColor || '#fef08a';
      const st = cur.style;
      if (st) {
        if (!fmt.fontFamily && st.fontFamily) fmt.fontFamily = st.fontFamily;
        if (!fmt.fontSize && st.fontSize) fmt.fontSize = st.fontSize;
        if (!fmt.fontWeight && st.fontWeight) fmt.fontWeight = st.fontWeight;
        if (st.fontWeight === 'bold' || Number(st.fontWeight) >= 600) fmt.bold = true;
        if (!fmt.italic && st.fontStyle === 'italic') fmt.italic = true;
        const deco = `${st.textDecorationLine || ''} ${st.textDecoration || ''}`;
        if (!fmt.underline && (cur.dataset?.typingUnderline === '1' || /\bunderline\b/i.test(deco))) fmt.underline = true;
        if (!fmt.strike && (cur.dataset?.typingStrike === '1' || /\bline-through\b/i.test(deco))) fmt.strike = true;
        if (!fmt.underlineColor && st.textDecorationColor) fmt.underlineColor = st.textDecorationColor;
        if (!fmt.underlineThickness && st.textDecorationThickness) fmt.underlineThickness = st.textDecorationThickness;
        if (!fmt.underlineOffset && st.textUnderlineOffset) fmt.underlineOffset = st.textUnderlineOffset;
        if (!fmt.color && st.color) fmt.color = st.color;
        if (!fmt.backgroundColor && st.backgroundColor) fmt.backgroundColor = st.backgroundColor;
      }
      cur = cur.parentElement;
    }
  };
  const typingSpan = host.querySelector('span[data-typing-caret="1"]');
  if (activeRange) {
    const startRef = activeRange.startContainer;
    if (startRef.nodeType === 3 && startRef.nodeValue === '\u200B' && startRef.parentElement?.dataset?.typingCaret === '1') {
      collectFromChain(startRef.parentElement);
    } else if (startRef.nodeType === 1 && activeRange.startOffset > 0 && startRef.childNodes[activeRange.startOffset - 1]) {
      collectFromChain(startRef.childNodes[activeRange.startOffset - 1]);
    } else {
      collectFromChain(startRef);
    }
  } else if (typingSpan) {
    collectFromChain(typingSpan);
  } else {
    let lastText = null;
    if (typeof document !== 'undefined' && document.createTreeWalker) {
      const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      let n = w.nextNode();
      while (n) {
        if ((n.nodeValue || '').replace(/[\u200B\uFEFF]/g, '').length > 0 || n.parentElement?.dataset?.typingCaret === '1') lastText = n;
        n = w.nextNode();
      }
    }
    if (lastText) collectFromChain(lastText);
  }
  if (activeRange && activeRange.collapsed && typeof document !== 'undefined' && document.queryCommandState) {
    try { if (!fmt.bold && document.queryCommandState('bold')) fmt.bold = true; } catch (_) {}
    try { if (!fmt.italic && document.queryCommandState('italic')) fmt.italic = true; } catch (_) {}
    try { if (!fmt.underline && document.queryCommandState('underline')) fmt.underline = true; } catch (_) {}
    try { if (!fmt.strike && document.queryCommandState('strikeThrough')) fmt.strike = true; } catch (_) {}
  }
  return Object.keys(fmt).length ? fmt : null;
}
function extractTailInlineFormattingFromHtml(htmlStr) {
  if (!htmlStr || typeof document === 'undefined') return null;
  const div = document.createElement('div');
  div.innerHTML = sanitizeInlineHTML(htmlStr);
  return extractActiveInlineFormatting(div, null);
}
function buildCollapsedTypingSpanHtml(fmt) {
  if (!fmt || typeof fmt !== 'object') return '';
  const styles = [];
  if (fmt.fontFamily) styles.push(`font-family:${fmt.fontFamily}`);
  if (fmt.fontSize) styles.push(`font-size:${fmt.fontSize}`);
  if (fmt.bold) styles.push(`font-weight:${fmt.fontWeight && Number(fmt.fontWeight) >= 600 ? fmt.fontWeight : 'bold'}`);
  if (fmt.italic) styles.push('font-style:italic');
  const deco = [];
  if (fmt.underline) deco.push('underline');
  if (fmt.strike) deco.push('line-through');
  if (deco.length) styles.push(`text-decoration-line:${deco.join(' ')}`);
  if (fmt.underline && fmt.underlineColor) styles.push(`text-decoration-color:${fmt.underlineColor}`);
  if (fmt.underline && fmt.underlineThickness) styles.push(`text-decoration-thickness:${fmt.underlineThickness}`);
  if (fmt.underline && fmt.underlineOffset) styles.push(`text-underline-offset:${fmt.underlineOffset}`);
  if (fmt.color) styles.push(`color:${fmt.color}`);
  if (fmt.backgroundColor) styles.push(`background-color:${fmt.backgroundColor}`);
  if (!styles.length) return '';
  const attrs = [
    'data-typing-caret="1"',
    ...(fmt.underline ? ['data-typing-underline="1"'] : []),
    ...(fmt.strike ? ['data-typing-strike="1"'] : []),
    `style="${escapeHTML(styles.join(';'))}"`
  ];
  return `<span ${attrs.join(' ')}>&#8203;</span>`;
}
function matchMarkdownListPrefix(rawText) {
  const clean = String(rawText || '').replace(/[\u200B\uFEFF]/g, '');
  const checkMatch = /^\[([\s\u00A0]*|[xX])\][\s\u00A0](.*)$/.exec(clean);
  if (checkMatch) {
    return {
      type: 'check',
      done: checkMatch[1].toLowerCase() === 'x',
      rest: checkMatch[2] || '',
      prefixLen: clean.length - (checkMatch[2] || '').length
    };
  }
  const bulletMatch = /^[-*•][\s\u00A0](.*)$/.exec(clean);
  if (bulletMatch) {
    return {
      type: 'bullet',
      done: false,
      rest: bulletMatch[1] || '',
      prefixLen: clean.length - (bulletMatch[1] || '').length
    };
  }
  const numMatch = /^1\.[\s\u00A0](.*)$/.exec(clean);
  if (numMatch) {
    return {
      type: 'number',
      done: false,
      rest: numMatch[1] || '',
      prefixLen: clean.length - (numMatch[1] || '').length
    };
  }
  return null;
}
function stripPrefixFromEditorHtml(el, stripCount) {
  if (!el || !stripCount) return;
  const activeFmt = extractActiveInlineFormatting(el, null);
  let rem = stripCount;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodesToVisit = [];
  let cur = walker.nextNode();
  while (cur) { nodesToVisit.push(cur); cur = walker.nextNode(); }
  for (const tn of nodesToVisit) {
    let val = String(tn.nodeValue || '').replace(/[\u200B\uFEFF]/g, '');
    if (!val.length) {
      tn.nodeValue = '';
      continue;
    }
    if (rem > 0) {
      if (val.length <= rem) {
        rem -= val.length;
        tn.nodeValue = '';
      } else {
        tn.nodeValue = val.slice(rem);
        rem = 0;
      }
    } else if (val !== tn.nodeValue) {
      tn.nodeValue = val;
    }
  }
  const pruneEmpty = (parent) => {
    Array.from(parent.childNodes).forEach(ch => {
      if (ch.nodeType === 1) {
        pruneEmpty(ch);
        if (!ch.childNodes.length && ch.tagName !== 'BR') ch.remove();
      } else if (ch.nodeType === 3 && !ch.nodeValue) {
        ch.remove();
      }
    });
  };
  pruneEmpty(el);
  if (!cardTextValue(el) && activeFmt) {
    const typingHtml = buildCollapsedTypingSpanHtml(activeFmt);
    if (typingHtml) el.innerHTML = typingHtml;
  }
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
    done:!!part.done,text:part.text,html:part.html||'',...(part.blockAlign?{blockAlign:part.blockAlign}:{})};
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
  const block=card && Array.from(card.querySelectorAll('[data-inner-block]')).find(el=>el.dataset.innerBlock===key);
  const host=block && Array.from(block.querySelectorAll('.node-title,.node-subtitle,[data-textbox-editor],.note-line-body')).at(-1);
  if (host) {
    activateCardText(host);
    const typingSpan = host.querySelector('span[data-typing-caret="1"]');
    if (typingSpan && offset === 0 && !cardTextValue(host)) {
      const zwsp = (typingSpan.firstChild && typingSpan.firstChild.nodeType === 3)
        ? typingSpan.firstChild
        : typingSpan.appendChild(document.createTextNode('\u200B'));
      const r = document.createRange();
      r.setStart(zwsp, zwsp.nodeValue.length);
      r.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    } else {
      setCaretOffset(host, offset);
    }
  }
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
  const type=line?.dataset.lineType || block?.lineType || 'text';
  const take=()=>{e.preventDefault();e.stopImmediatePropagation();};
  if (typeof isPageTextBlock === 'function' && isPageTextBlock(n) && host.matches('[data-edit-title]')) {
    if (e.key === 'Escape') {
      take();
      commitInlineEdit(false);
      return;
    }
    const cleanHostText = String(cardTextValue(host) || '').trim();
    if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      take();
      const isFromTitle = n.pageBlockRole === 'title';
      const activeFmt = !isFromTitle ? (extractActiveInlineFormatting(host) || extractTailInlineFormattingFromHtml(n.titleHtml || '')) : null;
      if (!isFromTitle && !cleanHostText && (n.lineType === 'check' || n.lineType === 'bullet' || n.lineType === 'number')) {
        const carriedHtml = buildCollapsedTypingSpanHtml(activeFmt);
        pushHistory();
        delete n.lineType;
        delete n.done;
        delete measuredHeights[n.id];
        if (carriedHtml) (window._pendingPageTypingHtml ||= {})[n.id] = carriedHtml;
        editingNodeId = n.id;
        editingSubtitle = false;
        pendingEditPoint = null;
        layout();
        persist();
        render();
        return;
      }
      const parts = typeof splitCardRange === 'function' ? splitCardRange(host) : null;
      const rightText = parts ? String(parts[1]?.text || '').trim() : '';
      const rightHtml = parts ? String(parts[1]?.html || '').trim() : '';
      if (parts && rightText) {
        const leftText = String(parts[0]?.text || '').trim();
        const leftHtml = String(parts[0]?.html || '').trim();
        const hasLeftRich = /<(b|strong|i|em|u|s|strike|mark|span)\b/i.test(leftHtml);
        const hasRightRich = /<(b|strong|i|em|u|s|strike|mark|span)\b/i.test(rightHtml);
        pushHistory();
        n.title = leftText;
        if (leftText && hasLeftRich) n.titleHtml = leftHtml;
        else delete n.titleHtml;
        delete measuredHeights[n.id];
        editingNodeId = null;
        editingSubtitle = false;
        editingLockedWidth = null;
        if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
        const created = insertPageTextBlockAfter(n.id, { title: rightText, edit: true, pushHistory: false, ensureVisible: true });
        if (created && hasRightRich) {
          created.titleHtml = rightHtml;
          persist();
          render();
        }
        return;
      }
      commitInlineEdit(true, true);
      const carriedHtml = !isFromTitle ? buildCollapsedTypingSpanHtml(activeFmt) : '';
      const sibs = children(n.parent);
      const sIdx = sibs.findIndex(s => s.id === n.id);
      const nextSib = sIdx >= 0 ? (sibs[sIdx + 1] || null) : null;
      const canReuseEmptyNext = !isFromTitle && !n.lineType && nextSib && isPageTextBlock(nextSib) &&
        !(nextSib.title || '').trim() && !(nextSib.titleHtml || '').replace(/[\u200B\uFEFF]/g, '').trim() && !nextSib.lineType;
      if (canReuseEmptyNext) {
        if (!pageBlockHasCustomBodyStyle(nextSib)) {
          const carried = extractCarriedPageBlockOpts(n, { carryLineType: false });
          if (carried.style) {
            nextSib.style = { ...(nextSib.style || {}), ...carried.style };
          }
        }
        if (carriedHtml) (window._pendingPageTypingHtml ||= {})[nextSib.id] = carriedHtml;
        setSelection([nextSib.id], nextSib.id);
        editingNodeId = nextSib.id;
        editingSubtitle = false;
        pendingEditPoint = null;
        layout();
        persist();
        render();
        ensureVisible(nextSib.id, { smooth: true, duration: 160 });
      } else {
        const created = insertPageTextBlockAfter(n.id, { edit: true, ensureVisible: true });
        if (created && carriedHtml) {
          (window._pendingPageTypingHtml ||= {})[created.id] = carriedHtml;
          render();
        }
      }
      return;
    }
    const isBackwardDel = e.key === 'Backspace' && !e.metaKey && !e.ctrlKey && isCaretCollapsed(host) && !getCaretOffset(host) && !cleanHostText;
    const isForwardDel = e.key === 'Delete' && !e.metaKey && !e.ctrlKey && isCaretCollapsed(host) && !cleanHostText;
    if (isBackwardDel && !cleanHostText && (n.lineType === 'check' || n.lineType === 'bullet' || n.lineType === 'number')) {
      take();
      const activeFmt = extractActiveInlineFormatting(host) || extractTailInlineFormattingFromHtml(n.titleHtml || '');
      const carriedHtml = buildCollapsedTypingSpanHtml(activeFmt);
      pushHistory();
      delete n.lineType;
      delete n.done;
      delete measuredHeights[n.id];
      if (carriedHtml) (window._pendingPageTypingHtml ||= {})[n.id] = carriedHtml;
      editingNodeId = n.id;
      editingSubtitle = false;
      pendingEditPoint = null;
      layout();
      persist();
      render();
      return;
    }
    if (isBackwardDel || isForwardDel) {
      const sibs = children(n.parent);
      const sIdx = sibs.findIndex(s => s.id === n.id);
      const prevSib = sIdx > 0 ? sibs[sIdx - 1] : null;
      const nextSib = sIdx >= 0 && sIdx < sibs.length - 1 ? sibs[sIdx + 1] : null;
      const parentCtr = n.parent ? node(n.parent) : null;
      const inSectionCol = Boolean(parentCtr && typeof isSectionColumn === 'function' && isSectionColumn(parentCtr));
      const canDelete = n.pageBlockRole !== 'title' && (sibs.length > 1 || inSectionCol);
      const focusPrev = prevSib && isPageTextBlock(prevSib) ? prevSib : null;
      const focusNext = nextSib && isPageTextBlock(nextSib) ? nextSib : null;
      const focusTarget = isForwardDel ? (focusNext || focusPrev) : (focusPrev || focusNext);
      if (canDelete || focusTarget) {
        take();
        const fromPositions = structuredClone(renderedPositions);
        editingNodeId = null;
        editingSubtitle = false;
        editingLockedWidth = null;
        if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
        if (canDelete) {
          pushHistory();
          nodes = nodes.filter(x => x.id !== n.id);
          delete measuredHeights[n.id];
          persist();
        }
        if (focusTarget) {
          setSelection([focusTarget.id], focusTarget.id);
          editingNodeId = focusTarget.id;
          editingSubtitle = false;
          pendingEditPoint = null;
        } else {
          clearSelection();
        }
        layout();
        render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 150 } });
        if (typeof syncToolbar === 'function') syncToolbar();
        return;
      }
    }
    if (!e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && isCaretCollapsed(host)) {
      const backwards = e.key === 'ArrowUp';
      const pos = getCaretOffset(host);
      const end = host.textContent.length;
      const sel = window.getSelection();
      const caret = sel && sel.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
      const r = host.getBoundingClientRect();
      const onEdge = backwards ? pos === 0 : pos === end;
      const edgeLine = caret && caret.height && (backwards ? caret.top - r.top < caret.height : r.bottom - caret.bottom < caret.height);
      if (onEdge || edgeLine || end === 0) {
        const sibs = children(n.parent);
        const sIdx = sibs.findIndex(s => s.id === n.id);
        let step = backwards ? sIdx - 1 : sIdx + 1;
        while (step >= 0 && step < sibs.length && !isPageTextBlock(sibs[step])) {
          step += backwards ? -1 : 1;
        }
        const destNode = sibs[step] || null;
        if (destNode && isPageTextBlock(destNode)) {
          take();
          commitInlineEdit(true, true);
          setSelection([destNode.id], destNode.id);
          editingNodeId = destNode.id;
          editingSubtitle = false;
          pendingEditPoint = null;
          layout();
          render();
          return;
        }
      }
    }
    return;
  }
  const action=cardKeyAction(e);
  if (action && e.repeat && (action==='body'||action==='sibling')) {take();return;}
  if (action==='body' || action==='sibling') {
    if (isFreeformMode()) {
      if (action==='sibling') { take(); return; }
    } else {
      const fresh=inTextBox && action==='body' ? false : consumeBodyStart(n,key);
      if (fresh || action==='sibling') {
        take();createRelatedCard(n.id,action==='sibling'?'sibling':'child');return;
      }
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
      if (!isFreeformMode() && n.parent===null && activeMap()) activeMap().name=n.title;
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
  const activeFmt = (key !== 'head') ? extractActiveInlineFormatting(host) : null;
  const parts=splitCardRange(host);
  if (!parts) return;
  take();
  const [left,right]=parts;
  const cleanHostTxt = String(cardTextValue(host) || '').trim();
  if ((type==='bullet' || type==='check' || type==='number') && block && !cleanHostTxt) {
    const carriedHtml = buildCollapsedTypingSpanHtml(activeFmt);
    pushHistory();
    block.lineType='text';
    block.done=false;
    block.text='';
    block.html=carriedHtml||'';
    focusCardBlock(n,key,0);
    return;
  }
  if (type!=='text' && !cleanHostTxt) {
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
      left.text=cardTextValue(host).trim()||n.title;
      left.html=cardInlineHTML(host)||n.titleHtml||'';
      right.text=right.html='';
    }
    n[field]=left.text;
    n[field+'Html']=left.html;
    if (key==='head' && !isFreeformMode() && n.parent===null && activeMap()) activeMap().name=n.title;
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
  if (block?.blockAlign) right.blockAlign = block.blockAlign;
  if (!String(right.text || '').trim() && activeFmt && !String(right.html || '').replace(/<[^>]+>/g, '').replace(/[\u200B\uFEFF]/g, '').trim()) {
    const carriedHtml = buildCollapsedTypingSpanHtml(activeFmt);
    if (carriedHtml) right.html = carriedHtml;
  }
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
    } else if (val || (typeof isPageTextBlock === 'function' && isPageTextBlock(target))) {
      const nextTitleHtml = val && hasRichTags ? rawHtml : '';
      if (val !== target.title || nextTitleHtml !== (target.titleHtml || '')) {
        pushHistory();
        target.title = val;
        if (nextTitleHtml) target.titleHtml = nextTitleHtml;
        else delete target.titleHtml;
        if (!isFreeformMode() && target.parent === null && activeMap()) {
          activeMap().name = val;
        }
        delete measuredHeights[target.id];
        persist();
      }
    }
    if (!val && !editingSubtitle && input.isContentEditable && typeof isPageTextBlock === 'function' && isPageTextBlock(target)) {
      input.innerHTML = '';
    }
  }
  editingNodeId = null;
  editingSubtitle = false;
  editingLockedWidth = null;
  if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
  if (keepDOM) return;
  if (input && document.activeElement === input && typeof input.blur === 'function') {
    input.blur();
  }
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
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
  const resizeHandle = e.target.closest('[data-resize]');
  if (resizeHandle) {
    e.stopPropagation();
    const card = resizeHandle.closest('.node');
    const target = card && node(card.dataset.id);
    if (target && !isPageRoot(target) && target.style && (target.style.customWidth || target.style.customHeight)) {
      pushHistory();
      delete target.style.customWidth;
      delete target.style.customHeight;
      if (isCanvasContainer(target) && target.container) {
        const { minWidth: _mw, minHeight: _mh, ...restCfg } = target.container;
        target.container = normalizeCanvasContainerConfig(restCfg);
      }
      delete measuredHeights[target.id];
      layout();
      persist();
      render();
      toast(
        isCanvasContainer(target)
          ? 'Reset container size to auto'
          : (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)
            ? 'Reset vinyl size to default'
            : (isCanvasMedia(target) ? 'Reset media size to auto' : 'Reset card size to auto'))
      );
    }
    return;
  }
  const cmCap = e.target.closest('[data-cm-caption]');
  if (cmCap) {
    e.stopPropagation();
    const nid = cmCap.dataset.cmCaption;
    const mn = node(nid);
    if (mn && isCanvasMedia(mn)) {
      editingMediaCaptionId = nid;
      render();
    }
    return;
  }
  const ctrResizeHandle = e.target.closest('[data-ctr-resize]');
  if (ctrResizeHandle) {
    e.stopPropagation();
    const nodeId = ctrResizeHandle.dataset.ctrNode;
    const blockId = ctrResizeHandle.dataset.ctrId;
    const target = node(nodeId);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === blockId) : null;
    if (target && blk && !isBlockLockedByContainer(target, blockId, true) && (blk.height !== undefined || blk.width !== undefined)) {
      const keepStruct = selectedStructTarget && selectedStructTarget.nodeId === nodeId && selectedStructTarget.blockIds.includes(blockId)
        ? { ids: selectedStructTarget.blockIds.slice(), kind: selectedStructTarget.kind }
        : null;
      pushHistory();
      delete blk.height;
      delete blk.width;
      delete measuredHeights[target.id];
      layout();
      persist();
      render();
      if (keepStruct && typeof selectStructuralTarget === 'function') {
        selectStructuralTarget(nodeId, keepStruct.ids, keepStruct.kind);
      }
      toast('Reset container size to auto');
    }
    return;
  }
  if (e.target.closest('.note-checkbox, [data-mini-table], [data-edit-cap], [data-audio-title], [data-audio-artist], [data-audio-act], .card-audio-seek, .card-audio-source-bar, .tbl-item-chrome, [contenteditable=true]')) return;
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
  const dblNode = node(card.dataset.id);
  if (!dblNode || isPageRoot(dblNode) || (typeof isStandaloneTable === 'function' && isStandaloneTable(dblNode))) return;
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
// Preserve the open depth through the space between siblings (inside cards and containers).
// Card outer padding or a group header remains an explicit shortcut. A pause in a gap returns just one level.
const GAL_REORDER_ITEM_SEL = '.ag-panel:not(.is-placeholder), .cm-grid-tile, .cm-car-thumb';
function isGalleryReorderItem(el) {
  return Boolean(el && el.matches && el.matches(GAL_REORDER_ITEM_SEL));
}
function galleryReorderItemFor(hit) {
  if (!hit || typeof hit.closest !== 'function') return null;
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return null;
  if (hit.closest('.cm-tile-del, .cm-gal-btn, .cm-car-arrow, .cm-gallery-hud')) return null;
  const itemEl = hit.closest(GAL_REORDER_ITEM_SEL);
  if (!itemEl) return null;
  const shell = itemEl.closest('.cm-gallery-shell');
  if (!shell) return null;
  const nid = itemEl.dataset.galNode || shell.dataset.galNode;
  if (!nid || typeof node !== 'function') return null;
  const mn = node(nid);
  if (!mn || !isCanvasGallery(mn)) return null;
  const items = Array.isArray(mn.media?.items) ? mn.media.items : [];
  return items.length >= 2 ? itemEl : null;
}

function bridgePickupGap(hit,path,now=performance.now()) {
  const s=pickupDepth;
  const parent=path.length ? path[path.length-1] : null;
  const depth=parent ? s.path?.indexOf(parent) : -1;
  const isCardParent=Boolean(parent && parent.classList && parent.classList.contains('node'));
  const isCanvasCtrParent=Boolean(isCardParent && parent.dataset.canvasContainer==='1');
  const innerSurface=!isCardParent && hit.closest('.card-bullet-list, .card-textbox-body, .card-container-body');
  const isGalleryGap=Boolean(isCardParent && hit.matches('.cm-gallery-shell.is-accordion, .cm-gallery-grid, .cm-car-thumbs'));
  const onGapSurface=isCanvasCtrParent
    ? Boolean(hit.matches('.node.is-canvas-container, .cc-body, .cc-placeholder, .cc-split-line') || hit.closest('.cc-placeholder'))
    : (isCardParent
      ? (hit.matches('.node-body, .card-row-group, .card-row-col') || isGalleryGap)
      : Boolean(innerSurface && parent.contains(innerSurface) && !hit.closest('.card-container-head')));
  if(!onGapSurface || !(depth>=0 && depth<s.index)) {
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
      if(s.gap!==gap || !parent.isConnected || innerBlockDrag || dragState || libDragState || resizeState || ctrResizeDrag || ccDividerDrag || window.__galReordering) return;
      s.gap=null;s.path=s.path.slice(0,depth+1);s.index=depth;
      highlightPickup(parent);
    },Math.max(0,due-now));
  }
  return true;
}
function showPickupSurface(block) {
  const old=pickupDepth.surface;
  const isCardLayer=Boolean(block && block.classList && block.classList.contains('node'));
  const isGalItem=isGalleryReorderItem(block);
  const card=(!isCardLayer && !isGalItem && block?.ownerDocument) ? block.closest('.node') : null;
  if(old && (!card || old.parentElement!==card)) {
    old.removeAttribute('data-visible');
    old.removeAttribute('data-pressed');
    old.removeAttribute('data-held');
    pickupDepth.surface=null;
  }
  if(!card || !card.offsetWidth || isGalItem) return;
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
function pinCardPickup(st) {
  if(!st.cardEl?.ownerDocument) return;
  if(pickupDepth.gap) cancelGap(pickupDepth);
  if(pickupDepth.timer) {clearTimeout(pickupDepth.timer);pickupDepth.timer=0;}
  highlightPickup(st.cardEl);
  st.cardEl.dataset.cardPressed='1';
  if(!st.movable) return;
  st.holdTimer=setTimeout(()=>{
    if(dragState!==st || st.active || st.selecting || !st.cardEl?.isConnected) return;
    st.sweep=null;
    st.cardEl.dataset.cardHeld='1';
    document.body.classList.add('block-held');
  },HOLD_MS);
}
function releaseCardPickup(st,clearDepth=false) {
  if(!st) return;
  clearTimeout(st.holdTimer);
  st.holdTimer=0;
  if(st.cardEl) {
    delete st.cardEl.dataset.cardPressed;
    delete st.cardEl.dataset.cardHeld;
  }
  document.body.classList.remove('block-held');
  if(clearDepth) clearPickupDepth();
}
function releasePickup(st) {
  clearTimeout(st.holdTimer);
  if(st.cardEl) {
    delete st.cardEl.dataset.cardPressed;
    delete st.cardEl.dataset.cardHeld;
  }
  document.body.classList.remove('block-held');
  clearPickupDepth();
}

function syncPickupAncestors(block) {
  if (Array.isArray(pickupDepth.ancestors)) {
    for (const el of pickupDepth.ancestors) {
      if (el?.dataset) delete el.dataset.pickupAncestor;
    }
  }
  const next = [];
  if (block && Array.isArray(pickupDepth.path)) {
    const idx = pickupDepth.path.indexOf(block);
    const limit = idx >= 0 ? idx : (pickupDepth.index || 0);
    for (let i = 0; i < limit; i++) {
      const anc = pickupDepth.path[i];
      if (anc && anc.isConnected && anc.dataset?.canvasContainer === '1') {
        anc.dataset.pickupAncestor = '1';
        next.push(anc);
      }
    }
  }
  pickupDepth.ancestors = next;
}
function clearPageVirtualLinePreview(immediate = false) {
  document.querySelectorAll('#nodes .node.is-canvas-container.has-virtual-line-hover').forEach(el => el.classList.remove('has-virtual-line-hover'));
  const previews = document.querySelectorAll('#nodes .page-virtual-line-preview');
  if (!previews.length) return;
  if (immediate) {
    previews.forEach(el => el.remove());
    return;
  }
  previews.forEach(el => {
    if (el.classList.contains('is-settling')) return;
    el.classList.remove('is-lifted');
    el.classList.add('is-settling');
    setTimeout(() => { if (el.isConnected) el.remove(); }, 195);
  });
}
function getPageOpenLineSlot(clientX, clientY) {
  if (typeof isPageMode !== 'function' || !isPageMode()) return null;
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return null;
  const allCtrs = Array.from(document.querySelectorAll('#nodes .node.is-canvas-container'));
  const candidates = [];
  for (const el of allCtrs) {
    if (el.classList.contains('is-drag-placeholder') || el.classList.contains('is-freeform-lifted')) continue;
    const ctr = node(el.dataset.id);
    if (!ctr || !isCanvasContainer(ctr)) continue;
    const isRootCtr = typeof isPageRoot === 'function' && isPageRoot(ctr);
    const isColCtr = typeof isSectionColumn === 'function' && isSectionColumn(ctr);
    const isSingleSecCtr = typeof isPageSection === 'function' && isPageSection(ctr) && (ctr.container?.layout || 'column') === 'column';
    if (!isRootCtr && !isColCtr && !isSingleSecCtr) continue;
    const kids = children(ctr.id);
    if (!isRootCtr && !kids.length) continue;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) continue;
    const pos = positions[ctr.id];
    if (!pos) continue;
    candidates.push({ ctr, el, pos, depth: pos.depth || 0, isRootCtr });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => (b.depth - a.depth) || (Number(a.isRootCtr) - Number(b.isRootCtr)));
  const pick = candidates[0];
  const { ctr: root, el: rootEl, pos } = pick;
  const gm = pos.gridMeta;
  const rr = rootEl.getBoundingClientRect();
  const scale = rr.width / Math.max(1, pos.width || rootEl.offsetWidth || 1);
  if (!scale) return null;
  const localX = (clientX - rr.left) / scale;
  const localY = (clientY - rr.top) / scale;
  const isCol = typeof isSectionColumn === 'function' && isSectionColumn(root);
  const ctrPad = Number.isFinite(Number(root.container?.pad)) ? Number(root.container.pad) : (isCol ? 0 : 12);
  const pad = gm?.pad ?? (pick.isRootCtr ? 28 : ctrPad);
  const fullW = gm?.fullW ?? Math.max(60, pos.width - pad * 2);
  if (localX < pad - 6 || localX > pad + fullW + 6) return null;
  const kids = children(root.id);
  let startY = pick.isRootCtr ? pad : (gm?.topPad ?? pad);
  if (kids.length) {
    if (gm && Array.isArray(gm.bands) && gm.bands.length) {
      const lastBand = gm.bands[gm.bands.length - 1];
      const lastNode = lastBand.kind === 'full' ? node(lastBand.id) : null;
      const lastBandBottom = Number.isFinite(lastBand.bottomY)
        ? lastBand.bottomY
        : ((Number(lastBand.oy) || 0) + (Number(lastBand.height) || 0));
      const stepGap = (lastNode && typeof isPageTextBlock === 'function' && isPageTextBlock(lastNode))
        ? (lastNode.pageBlockRole === 'title' ? 10 : 4)
        : 14;
      startY = lastBandBottom + stepGap;
    } else {
      let maxBottom = startY;
      let lastKid = null;
      for (const k of kids) {
        const kp = positions[k.id];
        if (!kp) continue;
        const relB = (kp.y + kp.height) - pos.y;
        if (relB >= maxBottom) {
          maxBottom = relB;
          lastKid = k;
        }
      }
      const stepGap = (lastKid && typeof isPageTextBlock === 'function' && isPageTextBlock(lastKid))
        ? (lastKid.pageBlockRole === 'title' ? 10 : 4)
        : 14;
      startY = maxBottom + stepGap;
    }
  }
  const LINE_H = 22;
  const STEP = 26;
  if (localY < startY - 2 || localY > pos.height - 6) return null;
  let slotIdx = Math.max(0, Math.floor((localY - startY + 2) / STEP));
  let slotTop = startY + slotIdx * STEP;
  if (slotTop + LINE_H > pos.height - 4) {
    if (slotIdx > 0 && startY + (slotIdx - 1) * STEP + LINE_H <= pos.height - 2) {
      slotIdx -= 1;
      slotTop = startY + slotIdx * STEP;
    } else {
      return null;
    }
  }
  return { root, rootEl, slotIdx, left: pad, top: slotTop, width: fullW, height: LINE_H };
}
function getPageRootOpenLineSlot(clientX, clientY) {
  return getPageOpenLineSlot(clientX, clientY);
}
function applyPageVirtualPreviewStyle(el, slot) {
  if (typeof effectiveStyle === 'function' && typeof fontVar === 'function') {
    const styleSrc = typeof findLastStyledBodyPageBlock === 'function' ? findLastStyledBodyPageBlock(slot.root.id) : null;
    const carried = styleSrc && typeof extractCarriedPageBlockOpts === 'function'
      ? extractCarriedPageBlockOpts(styleSrc, { carryLineType: false })
      : {};
    const st = effectiveStyle({ parent: slot.root.id, pageBlock: true, pageBlockRole: 'line', style: carried.style || {} });
    if (st?.font) el.style.fontFamily = fontVar(st.font);
    if (st?.size) el.style.fontSize = `${st.size}px`;
  }
  const bLeft = slot.rootEl.clientLeft || 0;
  const bTop = slot.rootEl.clientTop || 0;
  el.style.left = `${Math.round(slot.left - 4 - bLeft)}px`;
  el.style.top = `${Math.round(slot.top - bTop)}px`;
  el.style.width = `${Math.round(slot.width + 8)}px`;
  el.style.height = `${Math.round(slot.height)}px`;
}
function showPageVirtualLinePreview(slot) {
  if (!slot || !slot.rootEl) { clearPageVirtualLinePreview(false); return; }
  const virtualKey = `${slot.root.id}:${slot.slotIdx}`;
  const existing = slot.rootEl.querySelector(':scope > .page-virtual-line-preview:not(.is-settling)');
  if (existing && existing.dataset.virtualKey === virtualKey) {
    applyPageVirtualPreviewStyle(existing, slot);
    slot.rootEl.classList.add('has-virtual-line-hover');
    return;
  }
  document.querySelectorAll('#nodes .page-virtual-line-preview:not(.is-settling)').forEach(old => {
    old.classList.remove('is-lifted');
    old.classList.add('is-settling');
    setTimeout(() => { if (old.isConnected) old.remove(); }, 195);
  });
  const settling = document.querySelectorAll('#nodes .page-virtual-line-preview.is-settling');
  if (settling.length > 8) {
    for (let i = 0; i < settling.length - 8; i++) settling[i].remove();
  }
  document.querySelectorAll('#nodes .node.is-canvas-container.has-virtual-line-hover').forEach(c => {
    if (c !== slot.rootEl) c.classList.remove('has-virtual-line-hover');
  });
  const el = document.createElement('div');
  el.className = 'page-virtual-line-preview';
  el.dataset.virtualKey = virtualKey;
  el.setAttribute('aria-hidden', 'true');
  el.textContent = 'Type something…';
  applyPageVirtualPreviewStyle(el, slot);
  slot.rootEl.appendChild(el);
  void el.offsetWidth;
  el.classList.add('is-lifted');
  slot.rootEl.classList.add('has-virtual-line-hover');
}
function commitPageOpenLineClick(slot) {
  clearPageVirtualLinePreview(true);
  const root = slot?.root || (typeof getPageRoot === 'function' ? getPageRoot() : null);
  if (!root || typeof makePageTextBlockNode !== 'function') return;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  const styleSrc = typeof findLastStyledBodyPageBlock === 'function' ? findLastStyledBodyPageBlock(root.id) : null;
  const carried = styleSrc && typeof extractCarriedPageBlockOpts === 'function'
    ? extractCarriedPageBlockOpts(styleSrc, { carryLineType: false })
    : {};
  const tailFmt = styleSrc?.titleHtml ? extractTailInlineFormattingFromHtml(styleSrc.titleHtml) : null;
  const typingHtml = buildCollapsedTypingSpanHtml(tailFmt);
  const count = Math.min(Math.max(0, Number(slot?.slotIdx) || 0), 18) + 1;
  const inPageRoot = typeof isPageRoot === 'function' && isPageRoot(root);
  let created = null;
  for (let i = 0; i < count; i++) {
    created = makePageTextBlockNode({
      parent: root.id,
      role: 'line',
      ...(inPageRoot ? { gridSpan: 'full' } : {}),
      ...(carried.style ? { style: { ...carried.style } } : {}),
      title: ''
    });
    nodes.push(created);
  }
  if (!created) return;
  if (typingHtml) (window._pendingPageTypingHtml ||= {})[created.id] = typingHtml;
  setSelection([created.id], created.id);
  editingNodeId = created.id;
  editingSubtitle = false;
  pendingEditPoint = null;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [created.id], kind: 'reflow', duration: 130 } });
  ensureVisible(created.id, { smooth: true, duration: 180 });
}

function highlightPickup(block) {
  if (block) clearPageVirtualLinePreview(false);
  if(pickupDepth.current===block) {
    syncPickupAncestors(block);
    return;
  }
  if(pickupDepth.current) delete pickupDepth.current.dataset.pickupDepth;
  pickupDepth.current=block;
  if(block) block.dataset.pickupDepth='1';
  if(typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('pickup-canvas-container', Boolean(block?.dataset?.canvasContainer === '1'));
  }
  syncPickupAncestors(block);
  showPickupSurface(block);
}
function clearPickupDepth(immediate = false) {
  resetDepth(pickupDepth);
  highlightPickup(null);
  clearPageVirtualLinePreview(immediate);
}
function canvasContainerAncestors(el) {
  if (!el?.dataset?.id || !isFreeformMode()) return [];
  const out = [];
  const seen = new Set([el.dataset.id]);
  let cur = node(el.dataset.id);
  while (cur && cur.parent !== null) {
    if (seen.has(cur.parent)) break;
    seen.add(cur.parent);
    const p = node(cur.parent);
    if (!p) break;
    if (isCanvasContainer(p) && !isPageRoot(p)) {
      const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(p.id) : p.id;
      const domEl = $(`#nodes .node[data-id="${safeId}"]`);
      if (domEl) out.unshift(domEl);
    }
    cur = p;
  }
  return out;
}
function nearestPageBlockInGap(x, y, parentId = null, maxDy = 5) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (getPageOpenLineSlot(x, y)) return null;
  let best = null;
  let bestDist = Infinity;
  const xPad = parentId ? 2 : 4;
  const blocks = document.querySelectorAll('#nodes .node.is-page-block');
  for (let i = 0; i < blocks.length; i++) {
    const el = blocks[i];
    if (el.classList.contains('is-drag-placeholder') || el.classList.contains('is-freeform-lifted')) continue;
    if (parentId) {
      const n = node(el.dataset.id);
      if (!n || n.parent !== parentId) continue;
    }
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (x < r.left - xPad || x > r.right + xPad) continue;
    const dy = y < r.top ? (r.top - y) : (y > r.bottom ? (y - r.bottom) : 0);
    if (dy <= maxDy && dy < bestDist) {
      bestDist = dy;
      best = el;
    }
  }
  return best;
}
function pickupPath(hit,x,y) {
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return [];
  const card=hit.closest('.node');
  if(!card) return [];
  const cardNode = node(card.dataset.id);
  if (card.dataset.canvasContainer==='1' && cardNode && isPageRoot(cardNode)) {
    const bridged = nearestPageBlockInGap(x, y, cardNode.id, 5);
    return bridged ? [bridged] : [];
  }
  if (card.dataset.pageBlock==='1') return [card];
  const outerCtrs=canvasContainerAncestors(card);
  if(card.dataset.canvasContainer==='1') {
    if (cardNode) {
      const bridged = nearestPageBlockInGap(x, y, cardNode.id, 5);
      if (bridged) return [bridged];
    }
    return [...outerCtrs, card];
  }
  if (typeof audioLayoutEditNodeId !== 'undefined' && audioLayoutEditNodeId === card.dataset.id) {
    const compEl = hit.closest('[data-audio-comp]');
    if (compEl && card.contains(compEl)) return [...outerCtrs, card, compEl];
  }
  const galItem = galleryReorderItemFor(hit);
  if (galItem && card.contains(galItem)) return [...outerCtrs, card, galItem];
  const leaf=hit.closest('.card-inner-block');
  // Outer card frame/padding or a title-only card resolves directly to the card layer.
  if(!leaf || titleMovesCard(card,leaf)) return [...outerCtrs, card];
  const shells=shellsAt(hit);
  const innerPath=shells.map(shell=>shell.parentElement);
  // A group's own header or padding is a direct route back to that group inside the card.
  if(innerPath.length && innerPath.at(-1)===leaf) return [...outerCtrs, card, ...innerPath];
  return [...outerCtrs, card, ...innerPath, leaf];
}
function trackPickup(e) {
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) {
    clearPickupDepth(true);
    return false;
  }
  const hit=e.target;
  const path=pickupPath(hit,e.clientX,e.clientY);
  const inAudioLayoutEdit = typeof audioLayoutEditNodeId !== 'undefined' && Boolean(audioLayoutEditNodeId) &&
    Boolean(hit.closest(`.node[data-id="${CSS.escape(audioLayoutEditNodeId)}"].is-audio-edit-layout [data-audio-comp]`));
  const vsToggleHit = Boolean(hit.closest('.cm-vs-toggle'));
  const galItemHit = galleryReorderItemFor(hit);
  const galControlHit = Boolean(hit.closest('.cm-tile-del, .cm-gal-btn, .cm-car-arrow, .cm-gallery-hud'));
  if(e.altKey || e.shiftKey || e.pointerType==='touch' || galControlHit ||
     (!vsToggleHit && !inAudioLayoutEdit && !galItemHit && hit.closest('button,input,textarea,.note-checkbox,[data-resize],[data-media-resize],[data-ctr-resize],[data-drag-attachment],[data-row-divider],[data-cc-divider],[data-table-resizer],.is-table-entered,[data-note-editor],.card-audio-seek,.card-audio-source-bar,.card-audio-cover,[data-audio-act],[data-audio-title],[data-audio-comp].is-layout-draggable,.is-audio-edit-layout [data-audio-comp],.cm-stack-stage,[data-gal-act]')) ||
     (galItemHit && hit.closest('button:not(.cm-car-thumb)')) ||
     hit.closest('[contenteditable=true]')===document.activeElement) {
    clearPickupDepth();return false;
  }
  if (inAudioLayoutEdit) {
    const compEl = hit.closest('[data-audio-comp]');
    if (compEl) {
      resetDepth(pickupDepth);
      pickupDepth.path = path;
      pickupDepth.index = Math.max(0, path.length - 1);
      highlightPickup(compEl);
      return true;
    }
  }
  if(hit.closest('.note-bullet-dot') && pickupDepth.path?.[0]===path[0] && pickupDepth.index>=Math.max(1,path.length-2)) {
    resetDepth(pickupDepth);
    pickupDepth.path=path;pickupDepth.index=Math.max(0,path.length-1);
    highlightPickup(hit.closest('.card-inner-block'));
    return true;
  }
  if (!hit.closest('button,a,input,textarea,.cc-row-divider,.page-choreo-divider')) {
    const openSlot = getPageOpenLineSlot(e.clientX, e.clientY);
    if (openSlot && (!hit.closest('.node') || hit.closest('.node') === openSlot.rootEl)) {
      resetDepth(pickupDepth);
      highlightPickup(null);
      showPageVirtualLinePreview(openSlot);
      return false;
    }
  }
  if(bridgePickupGap(hit,path)) return true;
  if(!path.length) {
    resetDepth(pickupDepth);
    highlightPickup(null);
    clearPageVirtualLinePreview(false);
    return false;
  }
  // Keep the highlight at the same depth when passing over adjacent rows.
  const block=followDepth(pickupDepth,path,e.clientX,e.clientY,()=>{
    if(!hit.isConnected || innerBlockDrag || dragState || libDragState || resizeState || ctrResizeDrag || ccDividerDrag || window.__galReordering) return;
    trackPickup(e);
  },Boolean(hit.closest(LEAF_GROUP_SELECTOR)));
  highlightPickup(block);
}
function armNestedPickup(e) {
  const vsToggleHit = Boolean(e.target.closest('.cm-vs-toggle'));
  const galItemHit = galleryReorderItemFor(e.target);
  const galControlHit = Boolean(e.target.closest('.cm-tile-del, .cm-gal-btn, .cm-car-arrow, .cm-gallery-hud'));
  if(spaceHeld || e.button!==0 || e.altKey || e.shiftKey || e.metaKey || e.ctrlKey ||
    e.pointerType==='touch' || galControlHit ||
    (!vsToggleHit && !galItemHit && e.target.closest('button,input,textarea,select,a,.note-checkbox,.card-att,[data-table-dragbar],[data-resize],[data-ctr-resize],[data-media-resize],[data-drag-attachment],[data-row-divider],[data-cc-divider],[data-progress-track],[data-progress-ring],[data-rating-node],[data-cw-toggle],[data-blk-act],[data-tbl-act],[data-quick-note],[data-note-editor],.card-video-form,.card-audio-seek,.card-audio-source-bar,.card-audio-cover,[data-audio-act],[data-audio-title],.is-audio-edit-layout [data-audio-comp],.cw-img-slot,.cm-url-form,.cm-upload-pill,[data-cm-url-input],[data-cm-caption],[data-cm-caption-edit],.cm-stack-stage,[data-gal-act],.cm-car-thumbs,video,iframe,audio')) ||
    (galItemHit && e.target.closest('button:not(.cm-car-thumb)'))) return false;
  const path=pickupPath(e.target,e.clientX,e.clientY);
  if(!path.length) return false;
  const edit=e.target.closest('[contenteditable=true]');
  if(edit && (edit===document.activeElement || edit.closest('.is-editing-any'))) return false;
  const leaf=path.at(-1);
  // If pressed in transit, honour the highlight still visible to the user.
  const inTransit=Boolean(pickupDepth.gap && pickupDepth.current?.isConnected && path.includes(pickupDepth.gap.parent));
  const chosen = (vsToggleHit && leaf?.classList?.contains('card-inner-block'))
    ? leaf
    : (inTransit || path.includes(pickupDepth.current)?pickupDepth.current:path[0]);
  // Drilled into a gallery image item -> arm drag-to-reorder within that gallery
  if(chosen && isGalleryReorderItem(chosen)) {
    if(typeof window.__armGalleryReorder === 'function' && window.__armGalleryReorder(e, chosen)) {
      resetDepth(pickupDepth);
      e.preventDefault();
      return true;
    }
    return false;
  }
  // If user pressed directly on a carousel thumbnail before drilling in, keep native click/select
  if(galItemHit && galItemHit.matches('.cm-car-thumb') && chosen && chosen.classList.contains('node')) {
    return false;
  }
  const label=e.target.closest('[data-container-title]');
  const text=e.target.closest(CARD_TEXT_SELECTOR);
  const clickTextHost=!text ? e.target.closest('[data-paragraph]')?.querySelector('[data-textbox-editor]') : null;
  const textboxBody=!text && !clickTextHost ? e.target.closest('.card-textbox-body') : null;
  // Layer 0 (Canvas Container) or Card layer (standalone or inside a Canvas Container)
  if(chosen && chosen.classList.contains('node')) {
    const id=chosen.dataset.id;
    const n=node(id);
    if(!n) return false;
    const isCtr=chosen.dataset.canvasContainer==='1';
    if (isCtr && typeof getPageOpenLineSlot === 'function') {
      const openSlot = getPageOpenLineSlot(e.clientX, e.clientY);
      if (openSlot) {
        let cur = openSlot.root;
        while (cur) {
          if (cur.id === id) return false;
          cur = cur.parent ? node(cur.parent) : null;
        }
      }
    }
    const isPageBlkEl=chosen.dataset.pageBlock==='1';
    const resolvedTextHost=text || (isPageBlkEl ? chosen.querySelector('.node-title') : null);
    const secQuickWriteEl=e.target.closest('[data-section-quick-write]');
    const sectionQuickWriteId=secQuickWriteEl ? secQuickWriteEl.dataset.sectionQuickWrite : null;
    armWholeCard(e,chosen,id,isCtr ? {
      movable:true,
      fromCardLayer:true,
      sectionQuickWriteId
    } : {
      movable:isFreeformMode() || n.parent!==null,
      textHost:resolvedTextHost,
      clickTextHost,
      textboxBody,
      label,
      isPageBlockDrag:isPageBlkEl,
      fromCardLayer:!vsToggleHit
    });
    if (!vsToggleHit) e.preventDefault();
    return true;
  }
  if(e.target.closest('.note-bullet-dot')) return false;
  // The normal leaf handler knows how to edit text and operate widgets.
  if(chosen===leaf && chosen===e.target.closest('.card-inner-block') &&
     (text || e.target.closest('.card-widget-footer,.card-mini-table-wrap') || e.target.matches('.card-bullet-list'))) return false;
  const ownerCard=chosen.closest('.node') || e.target.closest('.node');
  if(!ownerCard || !armInnerBlockDrag(e,ownerCard,chosen,node(ownerCard.dataset.id),{textHost:text,clickTextHost,textboxBody,isVinylSleeveClick:vsToggleHit})) return false;
  innerBlockDrag.label=label;
  resetDepth(pickupDepth);
  if (!vsToggleHit) e.preventDefault();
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
window.addEventListener('blur',()=>{pointerAim=null;clearPickupDepth(true);document.body.classList.remove('option-pickup');});

$('#nodes').addEventListener('pointermove', e => {
  if ((innerBlockDrag && !innerBlockDrag.active) || (dragState && !dragState.active)) return;
  if (e.buttons || innerBlockDrag || attachmentDrag || libDragState || tableCtrl.gesture ||
      dragState || resizeState || marqueeDrag || panDrag || ctrResizeDrag || ccDividerDrag || window.__galReordering) {
    clearHoverUnder();
    clearPickupDepth(true);
    return;
  }
  sampleAim(e);
  trackPickup(e);
  if (editingNodeId || editingNoteId || document.activeElement?.matches('[data-textbox-editor]')) {
    clearHoverUnder();
    return;
  }

  const card = e.target.closest('.node');
  const overControl = Boolean(e.target.closest('.resize-handle, .fold-btn, .node-quick-add, .note-checkbox, .card-progress-bar, .card-progress-ring, .card-rating-dot, [data-drag-attachment], [data-table-resizer], [data-ctr-resize], [data-cc-divider], .mini-tbl-btn, input, textarea'));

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
  if((innerBlockDrag && !innerBlockDrag.active) || (dragState && !dragState.active)) return;
  clearHoverUnder(true);
  clearPickupDepth();
});

// Rich inline note editing helpers (caret offsets, live-on-Space list conversion, live height sync)
function getCaretOffset(el) {
  const cleanText = String(el.textContent || '').replace(/[\u200B\uFEFF]/g, '');
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return cleanText.length;
  const range = sel.getRangeAt(0);
  if (!el.contains(range.startContainer)) return cleanText.length;
  const pre = range.cloneRange();
  pre.selectNodeContents(el);
  pre.setEnd(range.startContainer, range.startOffset);
  return String(pre.toString() || '').replace(/[\u200B\uFEFF]/g, '').length;
}

function isCaretCollapsed(el) {
  const sel = window.getSelection();
  return Boolean(sel && sel.rangeCount && sel.isCollapsed && el.contains(sel.getRangeAt(0).startContainer));
}

function setCaretOffset(el, offset) {
  if (!el) return;
  el.focus();
  const textLen = String(el.textContent || '').replace(/[\u200B\uFEFF]/g, '').length;
  const target = Math.max(0, Math.min(offset, textLen));
  const range = document.createRange();
  const sel = window.getSelection();
  const typingSpan = el.querySelector('span[data-typing-caret="1"]');
  if (target === 0 && typingSpan && String(typingSpan.textContent || '').replace(/[\u200B\uFEFF]/g, '').length === 0) {
    const zwsp = (typingSpan.firstChild && typingSpan.firstChild.nodeType === 3)
      ? typingSpan.firstChild
      : typingSpan.appendChild(document.createTextNode('\u200B'));
    range.setStart(zwsp, zwsp.nodeValue.length);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    return;
  }
  if (!el.firstChild) {
    range.setStart(el, 0);
    range.collapse(true);
  } else {
    let remaining = target;
    let placed = false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let nodeCur = walker.nextNode();
    while (nodeCur) {
      const raw = nodeCur.nodeValue || '';
      const clean = raw.replace(/[\u200B\uFEFF]/g, '');
      if (remaining <= clean.length) {
        let seenClean = 0;
        let rawIdx = 0;
        while (rawIdx < raw.length && seenClean < remaining) {
          if (raw[rawIdx] !== '\u200B' && raw[rawIdx] !== '\uFEFF') seenClean++;
          rawIdx++;
        }
        range.setStart(nodeCur, rawIdx);
        range.collapse(true);
        placed = true;
        break;
      }
      remaining -= clean.length;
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

function computeCheckboxSpringFrames(stiffness = 320, damping = 26, opts = {}) {
  const k = typeof clampCheckStiffness === 'function' ? clampCheckStiffness(stiffness, 320) : 320;
  const c = typeof clampCheckDamping === 'function' ? clampCheckDamping(damping, 26) : 26;
  const startScale = Number.isFinite(opts.startScale) ? opts.startScale : 0.78;
  const initialVel = Number.isFinite(opts.initialVel) ? opts.initialVel : 3.4;
  // Estimate natural settling duration in ms (lower damping/stiffness = longer settle)
  const zeta = c / (2 * Math.sqrt(k));
  const omega0 = Math.sqrt(k);
  const rawDur = (4.6 / Math.max(0.18, zeta * omega0)) * 1000;
  const durationMs = Math.round(Math.min(720, Math.max(220, rawDur)));
  const steps = 18;
  const dt = (durationMs / 1000) / steps;
  const frames = [];
  let x = startScale;
  let v = initialVel;
  for (let i = 0; i <= steps; i++) {
    const clampedX = Math.max(0.65, Math.min(1.42, x));
    frames.push({ transform: `scale(${clampedX.toFixed(4)})` });
    // Semi-implicit Euler integration of spring force F = -k*(x - 1) - c*v
    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const a = -k * (x - 1) - c * v;
      v += a * subDt;
      x += v * subDt;
    }
  }
  frames[frames.length - 1] = { transform: 'scale(1)' };
  return { frames, durationMs };
}

function triggerCheckboxMotion(hostEl, anim = 'cb-sparkle', isDone = true, stiffness = 320, damping = 26) {
  if (!hostEl) return;
  const cleanAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(anim)) ? anim : 'none';
  if (cleanAnim === 'none') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const svg = hostEl.querySelector('svg');
  if (!svg) return;

  hostEl.classList.remove('is-animating-check', 'is-animating-uncheck');
  delete hostEl.dataset.animPlaying;
  void hostEl.offsetWidth;

  hostEl.dataset.animPlaying = cleanAnim;
  hostEl.classList.add(isDone ? 'is-animating-check' : 'is-animating-uncheck');

  let cleanupMs = 520;
  if (typeof svg.animate === 'function' && cleanAnim !== 'flip') {
    svg.getAnimations().forEach(a => a.cancel());
    const opts = isDone
      ? (cleanAnim === 'pop'
        ? { startScale: 0.72, initialVel: 4.8 }
        : (cleanAnim === 'draw'
          ? { startScale: 0.88, initialVel: 1.6 }
          : { startScale: 0.78, initialVel: 3.6 }))
      : { startScale: 1.08, initialVel: -1.8 };
    const { frames, durationMs } = computeCheckboxSpringFrames(stiffness, damping, opts);
    cleanupMs = Math.max(cleanupMs, durationMs + 60);
    svg.animate(frames, { duration: durationMs, easing: 'linear', fill: 'none' });
  }

  if (hostEl._checkAnimTimer) clearTimeout(hostEl._checkAnimTimer);
  hostEl._checkAnimTimer = setTimeout(() => {
    hostEl.classList.remove('is-animating-check', 'is-animating-uncheck');
    delete hostEl.dataset.animPlaying;
    hostEl._checkAnimTimer = null;
  }, cleanupMs);
}

function renumberNoteEditorLines(editor, numberStyle = 'decimal') {
  if (!editor) return;
  const lines = Array.from(editor.querySelectorAll('.note-line'));
  let numOrd = 0;
  for (const l of lines) {
    if (l.dataset.lineType === 'number') {
      numOrd++;
      const m = l.querySelector('.note-number-marker');
      if (m) m.textContent = typeof formatNumberMarker === 'function' ? formatNumberMarker(numOrd - 1, numberStyle) : `${numOrd}.`;
    } else {
      numOrd = 0;
    }
  }
}

function createNoteLineEl(nodeId, type, text = '', done = false) {
  const cleanType = (type === 'check' || type === 'bullet' || type === 'number') ? type : 'text';
  const div = document.createElement('div');
  div.className = `note-line note-line-${cleanType}`;
  div.dataset.lineType = cleanType;
  if (cleanType === 'check') div.dataset.done = done ? '1' : '0';
  if (cleanType === 'check') {
    const eff = effectiveStyle(node(nodeId));
    const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(eff.checkAnim)) ? eff.checkAnim : 'none';
    const effStiff = typeof clampCheckStiffness === 'function' ? clampCheckStiffness(eff.checkStiffness, 320) : 320;
    const effDamp = typeof clampCheckDamping === 'function' ? clampCheckDamping(eff.checkDamping, 26) : 26;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-checkbox';
    btn.setAttribute('contenteditable', 'false');
    btn.setAttribute('tabindex', '-1');
    btn.dataset.checkNode = nodeId;
    btn.dataset.checkAnim = effAnim;
    if (effAnim !== 'none') {
      btn.dataset.checkStiffness = String(effStiff);
      btn.dataset.checkDamping = String(effDamp);
    }
    btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Toggle item');
    btn.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, done, eff.checkColor, effAnim);
    div.appendChild(btn);
  } else if (cleanType === 'bullet') {
    const dot = document.createElement('span');
    dot.className = 'note-bullet-dot';
    dot.setAttribute('contenteditable', 'false');
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = '•';
    div.appendChild(dot);
  } else if (cleanType === 'number') {
    const eff = effectiveStyle(node(nodeId));
    const num = document.createElement('span');
    num.className = 'note-number-marker';
    num.setAttribute('contenteditable', 'false');
    num.setAttribute('aria-hidden', 'true');
    num.textContent = typeof formatNumberMarker === 'function' ? formatNumberMarker(0, eff.numberStyle) : '1.';
    div.appendChild(num);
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
  lineEl.querySelectorAll('.note-checkbox, .note-bullet-dot, .note-number-marker').forEach(el => el.remove());
  lineEl.className = `note-line note-line-${newType}`;
  lineEl.dataset.lineType = newType;
  if (newType === 'check') {
    const eff = effectiveStyle(node(nodeId));
    const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(eff.checkAnim)) ? eff.checkAnim : 'none';
    const effStiff = typeof clampCheckStiffness === 'function' ? clampCheckStiffness(eff.checkStiffness, 320) : 320;
    const effDamp = typeof clampCheckDamping === 'function' ? clampCheckDamping(eff.checkDamping, 26) : 26;
    lineEl.dataset.done = done ? '1' : '0';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-checkbox';
    btn.setAttribute('contenteditable', 'false');
    btn.setAttribute('tabindex', '-1');
    btn.dataset.checkNode = nodeId;
    btn.dataset.checkAnim = effAnim;
    if (effAnim !== 'none') {
      btn.dataset.checkStiffness = String(effStiff);
      btn.dataset.checkDamping = String(effDamp);
    }
    btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Toggle item');
    btn.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, done, eff.checkColor, effAnim);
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
    } else if (newType === 'number') {
      const eff = effectiveStyle(node(nodeId));
      const num = document.createElement('span');
      num.className = 'note-number-marker';
      num.setAttribute('contenteditable', 'false');
      num.setAttribute('aria-hidden', 'true');
      num.textContent = typeof formatNumberMarker === 'function' ? formatNumberMarker(0, eff.numberStyle) : '1.';
      lineEl.insertBefore(num, body);
      renumberNoteEditorLines(editor, eff.numberStyle);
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
  if (e.target.closest('[data-note-editor] .note-checkbox, [data-paragraph] .note-checkbox, [data-page-check]')) {
    e.preventDefault();
  }
});

$('#nodes').addEventListener('input', e => {
  if (e.target.matches('[data-note-line-body], [data-paragraph] [data-textbox-editor]')) {
    const bodyEl = e.target;
    const lineEl = bodyEl.closest('.note-line');
    syncLineEmptyState(bodyEl);
    if (!e.isComposing && lineEl && lineEl.dataset.lineType === 'text') {
      const m = matchMarkdownListPrefix(bodyEl.textContent);
      if (m) {
        const prevCaret = getCaretOffset(bodyEl);
        stripPrefixFromEditorHtml(bodyEl, m.prefixLen);
        convertNoteLineType(lineEl, m.type, m.done);
        e.stopImmediatePropagation();
        startBulletAt(bodyEl, Math.max(0, prevCaret - m.prefixLen), m.type, m.done);
        return;
      }
    }
    syncLiveEditingCard(bodyEl.closest('.node'));
    return;
  }
  if (e.target.matches('[data-edit-title], [data-edit-sub]')) {
    if (e.target.textContent === '' && (e.target.innerHTML === '<br>' || e.target.innerHTML === '<br/>')) {
      e.target.innerHTML = '';
    }
    const cardEl = e.target.closest('.node');
    if (cardEl && cardEl.classList.contains('is-page-block')) {
      const cleanText = cardTextValue(e.target).trim();
      cardEl.classList.toggle('is-empty-line', !cleanText);
      const targetNode = e.target.matches('[data-edit-title]') ? node(cardEl.dataset.id) : null;
      if (!e.isComposing && targetNode && typeof isPageTextBlock === 'function' && isPageTextBlock(targetNode) && targetNode.pageBlockRole !== 'title' && !targetNode.lineType) {
        const m = matchMarkdownListPrefix(e.target.textContent);
        if (m) {
          const prevCaret = getCaretOffset(e.target);
          stripPrefixFromEditorHtml(e.target, m.prefixLen);
          const nextHtml = sanitizeInlineHTML(e.target.innerHTML).trim();
          const nextText = cardTextValue(e.target).trim();
          pushHistory();
          targetNode.lineType = m.type;
          if (m.type === 'check') targetNode.done = Boolean(m.done);
          else delete targetNode.done;
          targetNode.title = nextText;
          if (nextText && /<(b|strong|i|em|u|s|strike|mark|span)\b/i.test(nextHtml)) {
            targetNode.titleHtml = nextHtml;
          } else if (!nextText && nextHtml.includes('data-typing-caret')) {
            (window._pendingPageTypingHtml ||= {})[targetNode.id] = nextHtml;
            delete targetNode.titleHtml;
          } else {
            delete targetNode.titleHtml;
          }
          delete measuredHeights[targetNode.id];
          editingNodeId = targetNode.id;
          editingSubtitle = false;
          pendingEditPoint = null;
          layout();
          persist();
          render();
          const freshHost = $(`.node[data-id="${CSS.escape(targetNode.id)}"] [data-edit-title="${CSS.escape(targetNode.id)}"]`);
          if (freshHost) setCaretOffset(freshHost, Math.max(0, prevCaret - m.prefixLen));
          if (typeof syncTextSelectionToolbar === 'function') syncTextSelectionToolbar();
          return;
        }
      }
    }
    syncLiveEditingCard(cardEl);
  }
});

$('#nodes').addEventListener('click', e => {
  const secQuickMedia = e.target.closest('[data-section-quick-media]');
  if (secQuickMedia) {
    e.stopPropagation();
    e.preventDefault();
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
    closeOverlays();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    const ctrId = secQuickMedia.dataset.sectionQuickMedia;
    if (ctrId && node(ctrId) && typeof addFreeformMedia === 'function') {
      addFreeformMedia({ mediaType: 'image' }, 0, 0, { parentId: ctrId, ensureVisible: false });
    }
    return;
  }
  const secRemoveCol = e.target.closest('[data-section-remove-col]');
  if (secRemoveCol) {
    e.stopPropagation();
    e.preventDefault();
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
    closeOverlays();
    const colId = secRemoveCol.dataset.sectionRemoveCol;
    const colNode = node(colId);
    if (colNode && isSectionColumn(colNode)) {
      const parentId = colNode.parent;
      const fromPositions = structuredClone(renderedPositions);
      pushHistory();
      const desc = new Set([colId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const it of nodes) {
          if (it.parent && desc.has(it.parent) && !desc.has(it.id)) { desc.add(it.id); changed = true; }
        }
      }
      nodes = nodes.filter(it => !desc.has(it.id));
      if (parentId) {
        children(parentId).forEach(sib => { if (sib.style && sib.style.customWidth) delete sib.style.customWidth; });
        setSelection([parentId], parentId);
      } else {
        clearSelection();
      }
      layout();
      persist();
      render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 220 } });
      toast('Removed column');
    }
    return;
  }
  const pageQuickWrite = e.target.closest('[data-page-quick-write]');
  if (pageQuickWrite) {
    e.stopPropagation();
    e.preventDefault();
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
    closeOverlays();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    const root = typeof getPageRoot === 'function' ? getPageRoot() : null;
    const rootKids = root ? children(root.id) : [];
    const lastKid = rootKids.length ? rootKids[rootKids.length - 1] : null;
    if (lastKid && typeof isPageTextBlock === 'function' && isPageTextBlock(lastKid) && !(lastKid.title || '').trim()) {
      setSelection([lastKid.id], lastKid.id);
      editingNodeId = lastKid.id;
      editingSubtitle = false;
      pendingEditPoint = null;
      render();
      ensureVisible(lastKid.id, { smooth: true, duration: 180 });
    } else {
      addFreeformCard(0, 0, { pageBlock: true, edit: true, ensureVisible: true });
    }
    return;
  }
  const secQuickWrite = e.target.closest('[data-section-quick-write]');
  if (secQuickWrite) {
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
    if (Date.now() < (window._ffDragSuppressClickUntil || 0)) return;
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    const ctrId = secQuickWrite.dataset.sectionQuickWrite;
    const ctr = node(ctrId);
    if (ctr && isCanvasContainer(ctr) && children(ctrId).length === 0) {
      addCardToContainer(ctrId, { pageBlock: true, edit: true });
    }
    return;
  }
  const ccCollapse = e.target.closest('[data-cc-collapse]');
  if (ccCollapse) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    toggleContainerCollapse(ccCollapse.dataset.ccCollapse);
    return;
  }
  const ccAdd = e.target.closest('[data-cc-add]');
  if (ccAdd) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    addCardToContainer(ccAdd.dataset.ccAdd);
    return;
  }
  const ccLayout = e.target.closest('[data-cc-layout]');
  if (ccLayout) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    setContainerLayout(ccLayout.dataset.ccId, ccLayout.dataset.ccLayout);
    return;
  }
  const ccCols = e.target.closest('[data-cc-cols]');
  if (ccCols) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    const ctr = node(ccCols.dataset.ccCols);
    if (ctr && isCanvasContainer(ctr)) {
      const cur = Number(ctr.container?.columns) || 2;
      const next = cur >= 4 ? 2 : cur + 1;
      setContainerLayout(ctr.id, 'grid', { columns: next });
    }
    return;
  }
  const ccUngroup = e.target.closest('[data-cc-ungroup]');
  if (ccUngroup) {
    e.stopPropagation();
    e.preventDefault();
    closeOverlays();
    ungroupContainer(ccUngroup.dataset.ccUngroup);
    return;
  }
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
    const pageCheckId = cb.dataset.pageCheck;
    if (pageCheckId) {
      const target = node(pageCheckId);
      if (target && typeof isPageTextBlock === 'function' && isPageTextBlock(target) && target.lineType === 'check') {
        const baseSt = effectiveStyle(target);
        const effAnim = baseSt.checkAnim || 'none';
        const effStiff = baseSt.checkStiffness ?? 320;
        const effDamp = baseSt.checkDamping ?? 26;
        pushHistory();
        target.done = !target.done;
        const nextDone = Boolean(target.done);
        persist();
        render();
        if (effAnim !== 'none') {
          const freshCb = $(`.node[data-id="${CSS.escape(target.id)}"] [data-page-check="${CSS.escape(target.id)}"]`);
          if (freshCb) triggerCheckboxMotion(freshCb, effAnim, nextDone, effStiff, effDamp);
        }
      }
      return;
    }
    const paragraph = cb.closest('[data-paragraph]');
    if (paragraph) {
      const target = node(paragraph.closest('.node').dataset.id);
      const blkId = paragraph.dataset.paragraph;
      const block = target?.blocks?.find(b => b.id === blkId);
      if (block) {
        const parentList = typeof listOf === 'function' ? listOf(target, blkId) : null;
        const baseSt = effectiveStyle(target);
        const effAnim = block.checkAnim || parentList?.checkAnim || baseSt.checkAnim || 'none';
        const effStiff = block.checkStiffness ?? parentList?.checkStiffness ?? baseSt.checkStiffness ?? 320;
        const effDamp = block.checkDamping ?? parentList?.checkDamping ?? baseSt.checkDamping ?? 26;
        pushHistory();
        block.done = !block.done;
        const nextDone = Boolean(block.done);
        persist();
        render();
        if (effAnim !== 'none') {
          const freshCb = $(`.node[data-id="${CSS.escape(target.id)}"] [data-paragraph="${CSS.escape(blkId)}"] .note-checkbox`);
          if (freshCb) triggerCheckboxMotion(freshCb, effAnim, nextDone, effStiff, effDamp);
        }
      }
      return;
    }
    const lineEl = cb.closest('.note-line');
    const editor = cb.closest('[data-note-editor]');
    if (editor && lineEl) {
      const nextDone = lineEl.dataset.done !== '1';
      lineEl.dataset.done = nextDone ? '1' : '0';
      cb.setAttribute('aria-pressed', nextDone ? 'true' : 'false');
      const eff = effectiveStyle(node(editor.dataset.noteEditor));
      const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(eff.checkAnim)) ? eff.checkAnim : 'none';
      cb.dataset.checkAnim = effAnim;
      cb.innerHTML = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, nextDone, eff.checkColor, effAnim);
      if (effAnim !== 'none') triggerCheckboxMotion(cb, effAnim, nextDone, eff.checkStiffness, eff.checkDamping);
      return;
    }
    const nodeId = cb.dataset.checkNode;
    const idx = Number(cb.dataset.checkIdx);
    const target = node(nodeId);
    if (target && target.content) {
      const lines = contentToNoteLines(target.content);
      if (lines[idx] && lines[idx].type === 'check') {
        const eff = effectiveStyle(target);
        const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(eff.checkAnim)) ? eff.checkAnim : 'none';
        pushHistory();
        lines[idx].done = !lines[idx].done;
        const nextDone = Boolean(lines[idx].done);
        target.content = noteLinesToContent(lines);
        persist();
        render();
        if (effAnim !== 'none') {
          const freshCb = $(`.node[data-id="${CSS.escape(target.id)}"] .note-checkbox[data-check-idx="${idx}"]`);
          if (freshCb) triggerCheckboxMotion(freshCb, effAnim, nextDone, eff.checkStiffness, eff.checkDamping);
        }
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
      } else if (mode === 'water-cup') {
        const max = Math.max(1, Number(blk.maxCups) || 8);
        blk.cups = blk.cups === val ? Math.max(0, val - 1) : Math.min(max, val);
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
  const clickedCardAtt = e.target.closest('.card-att[data-att-id]');
  if (clickedCardAtt) {
    e.stopPropagation();
    openAttachmentPopover(clickedCardAtt);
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

  const card = e.target.closest('.node');
  const hoverReady = e.target.closest('.node-title,.node-subtitle,.note-line-body');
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
  if (typeof window !== 'undefined' && window._suppressNodeFocusout) return;
  if (!e.target?.isConnected || !$('#nodes')?.contains(e.target)) return;
  if (e.relatedTarget?.closest('#slash-menu, #text-selection-toolbar, #sel-color-submenu, #check-submenu, #bullet-submenu, #number-submenu, #block-appear-submenu, #sel-more-menu, #text-menu, #card-text-menu, #card-align-submenu, [data-dd="text-menu"], [data-float="text"], #font-dropdown, #font-bookmark-popover, #font-browser-popup, #font-library-popup, #font-lib-ctx-menu')) return;
  if (typeof isAnyFontUIOpen === 'function' && isAnyFontUIOpen()) return;
  if (e.target.matches('[data-cm-caption-edit]')) {
    const nid = e.target.dataset.cmCaptionEdit;
    const nextCap = String(e.target.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 240);
    editingMediaCaptionId = null;
    updateCanvasMedia(nid, { caption: nextCap });
    return;
  }
  if (e.target.matches('[data-edit-title], [data-edit-sub]') && editingNodeId) {
    const editAttrId = e.target.getAttribute('data-edit-title') || e.target.getAttribute('data-edit-sub');
    if (editAttrId === editingNodeId) commitInlineEdit(true);
  } else if (e.target.matches('[data-note-line-body]') && editingNoteId) {
    const editor = e.target.closest('[data-note-editor]');
    if (editor && e.relatedTarget && editor.contains(e.relatedTarget)) return;
    commitNoteEdit(true);
  }
});

$('#nodes').addEventListener('keydown', e => {
  if (e.target.matches('[data-cm-caption-edit]')) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.target.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      editingMediaCaptionId = null;
      render();
    }
    e.stopPropagation();
    return;
  }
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
  const isSinglePageBlk = Boolean(dragInfo.isPageBlockDrag && (!dragInfo.liftedIds || dragInfo.liftedIds.length <= 1));
  const targetTilt = isSinglePageBlk ? 0 : Math.max(-2.6, Math.min(2.6, dx * 0.24));
  dragInfo.tilt = isSinglePageBlk ? 0 : ((dragInfo.tilt || 0) * 0.72 + targetTilt * 0.28);
  const x = clientX - dragInfo.grabOffsetX;
  const y = clientY - dragInfo.grabOffsetY;
  dragInfo.ghostX = x;
  dragInfo.ghostY = y;
  const targetScale = isSinglePageBlk ? 1.012 : (dragInfo.overStash ? 0.84 : 1.035);
  dragInfo._ghostScale = dragInfo._ghostScale === undefined
    ? targetScale
    : (dragInfo._ghostScale * 0.72 + targetScale * 0.28);
  ghostEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${dragInfo._ghostScale.toFixed(3)}) rotate(${dragInfo.tilt.toFixed(2)}deg)`;
}

function cloneCardForGhost(sourceCard, origNode, fallbackWidth, idPrefix = 'ghost') {
  if (sourceCard) {
    const clone = sourceCard.cloneNode(true);
    clone.classList.remove('is-drag-placeholder', 'is-freeform-lifted', 'is-resizing', 'show-under-preview', 'just-settled', 'is-dragging-raf');
    if (!clone.classList.contains('is-page-block')) {
      clone.classList.add('selected');
    } else {
      clone.classList.remove('selected');
    }
    clone.removeAttribute('data-id');
    delete clone.dataset.pickupDepth;
    delete clone.dataset.cardPressed;
    delete clone.dataset.cardHeld;
    clone.querySelectorAll('.fold-btn, .node-quick-add, .resize-handle, .under-header-preview, .pickup-surface, .cc-row-divider, .ls-video-trimbar, .ls-video-corner, .ls-video-surface').forEach(el => el.remove());
    const origVideos = Array.from(sourceCard.querySelectorAll('video'));
    let vidIdx = 0;
    clone.querySelectorAll('iframe, video').forEach(media => {
      if (media.tagName === 'VIDEO') {
        const srcVid = origVideos[vidIdx++];
        if (srcVid && srcVid.videoWidth > 0 && srcVid.videoHeight > 0) {
          try {
            const snap = document.createElement('canvas');
            snap.className = media.className || 'cm-el cm-video';
            snap.width = srcVid.videoWidth;
            snap.height = srcVid.videoHeight;
            snap.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
            const ctx = snap.getContext('2d');
            if (ctx) {
              ctx.drawImage(srcVid, 0, 0, snap.width, snap.height);
              media.replaceWith(snap);
              return;
            }
          } catch (_) {}
        }
      }
      const ph = document.createElement('div');
      ph.style.cssText = 'width:100%;height:100%;background:#0d1016;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.72);font-size:12px;font-weight:600;';
      ph.textContent = 'Video';
      media.replaceWith(ph);
    });
    // Prefix SVG pattern/mask IDs inside the clone so they never collide with the canvas placeholder
    clone.querySelectorAll('svg [id]').forEach(el => {
      const oldId = el.getAttribute('id');
      if (!oldId) return;
      const nextId = `${idPrefix}_${oldId}`;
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
    return clone;
  }
  const st = origNode ? effectiveStyle(origNode) : settings;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="node" style="width:${Math.max(120, Math.round(fallbackWidth || 220))}px;background:${st.fill};"><div class="node-body"><div class="node-title" style="font-family:${fontVar(st.font)};font-weight:${st.bold ? 600 : 500};">${escapeHTML(origNode ? origNode.title : '')}</div></div></div>`;
  return wrap.firstElementChild;
}

function findFreeformContainerAt(worldX, worldY, excludeSet = new Set(), posMap = null) {
  const inPage = typeof isPageMode === 'function' && isPageMode();
  const sourcePos = posMap || positions;
  let best = null;
  let bestDepth = -1;
  for (const n of nodes) {
    if (!isCanvasContainer(n) || n.collapsed || excludeSet.has(n.id)) continue;
    if (inPage && isPageRoot(n)) continue;
    const p = sourcePos[n.id] || positions[n.id] || renderedPositions[n.id];
    if (!p) continue;
    if (worldX >= p.x && worldX <= p.x + p.width && worldY >= p.y && worldY <= p.y + p.height) {
      const d = p.depth || 0;
      if (d >= bestDepth) {
        best = n;
        bestDepth = d;
      }
    }
  }
  if (!best && inPage) {
    const root = typeof getPageRoot === 'function' ? getPageRoot() : null;
    if (root && !excludeSet.has(root.id)) return root;
  }
  return best;
}

function removeFreeformMeasureProbe() {
  const probe = typeof document !== 'undefined' ? document.getElementById('ff-measure-probe') : null;
  if (probe) probe.remove();
}

function getFreeformMeasureProbe() {
  if (typeof document === 'undefined' || !document.body) return null;
  let probe = document.getElementById('ff-measure-probe');
  if (!probe) {
    probe = document.createElement('div');
    probe.id = 'ff-measure-probe';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(probe);
  }
  return probe;
}

function syncPreviewMeasuredHeights(dragInfo) {
  if (typeof document === 'undefined' || !dragInfo) return;
  const liftedSet = dragInfo.liftedSet || (dragInfo.freeformDrag ? new Set(dragInfo.liftedIds || []) : new Set([dragInfo.id]));
  const primaryId = (dragInfo.topDragIds && dragInfo.topDragIds[0]) || dragInfo.id;

  // Match syncMeasuredDOMLayout() floor logic identically (see /DRAG_PREVIEW_INVARIANTS.md):
  // NEVER use stale nodeSize(target).height (which includes stale measuredHeights[id]) as minHeight.
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;

    // 1. Measure visible non-lifted sibling cards whose width or projected height needs verification
    const domEls = $$('#nodes .node[data-id]');
    for (const el of domEls) {
      const id = el.dataset.id;
      if (!id || liftedSet.has(id)) continue;
      const target = node(id);
      const pos = positions[id];
      if (!target || !pos) continue;
      const isStandaloneMedia = typeof isCanvasMedia === 'function' && isCanvasMedia(target) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(target)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)));
      if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || isStandaloneMedia) continue;

      const initW = dragInfo.initialPositions?.[id]?.width;
      const curW = Number.parseFloat(el.style.width) || el.offsetWidth || 0;
      const widthChanged = Math.abs(pos.width - curW) > 1 || (Number.isFinite(initW) && Math.abs(pos.width - initW) > 1);
      if (widthChanged || measuredHeights[id] === undefined) {
        const prevW = el.style.width;
        const prevMinH = el.style.minHeight;
        const st = typeof effectiveStyle === 'function' ? effectiveStyle(target) : target.style;
        const floorH = st && st.customHeight ? st.customHeight : 0;
        el.style.width = `${pos.width}px`;
        el.style.minHeight = floorH ? `${floorH}px` : '0px';
        const measured = Math.ceil(el.offsetHeight || 0);
        el.style.width = prevW;
        el.style.minHeight = prevMinH;
        if (measured > 0 && (Math.abs((measuredHeights[id] || 0) - measured) > 1 || Math.abs(pos.height - measured) > 1)) {
          measuredHeights[id] = measured;
          changed = true;
        }
      }
    }

    // 2. Measure the primary dragged card at its exact preview width & depth using an offscreen probe
    if (primaryId && positions[primaryId]) {
      const dragNode = node(primaryId);
      const sp = positions[primaryId];
      const isDragStandaloneMedia = dragNode && typeof isCanvasMedia === 'function' && isCanvasMedia(dragNode) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(dragNode)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(dragNode)));
      if (dragNode && !(typeof isCanvasContainer === 'function' && isCanvasContainer(dragNode)) && !isDragStandaloneMedia && typeof cardMarkup === 'function') {
        const probe = getFreeformMeasureProbe();
        if (probe) {
          const st = typeof effectiveStyle === 'function' ? effectiveStyle(dragNode) : dragNode.style;
          const floorH = st && st.customHeight ? st.customHeight : 0;
          probe.innerHTML = cardMarkup(dragNode, { x: 0, y: 0, width: sp.width, height: floorH, depth: sp.depth || 0, side: sp.side }, new Set());
          const probeEl = probe.firstElementChild;
          if (probeEl) {
            probeEl.style.position = 'relative';
            probeEl.style.transform = 'none';
            probeEl.style.width = `${sp.width}px`;
            probeEl.style.minHeight = floorH ? `${floorH}px` : '0px';
            const measured = Math.ceil(probeEl.offsetHeight || 0);
            if (measured > 0 && (Math.abs((measuredHeights[primaryId] || 0) - measured) > 1 || Math.abs(sp.height - measured) > 1)) {
              measuredHeights[primaryId] = measured;
              changed = true;
            }
          }
        }
      }
    }

    if (!changed) break;
    layout();
  }
}

function syncGhostToTargetSize(dragInfo, targetNode, targetPos) {
  if (!dragInfo || !ghostEl || !targetNode || !targetPos) return;
  if (dragInfo.liftedIds && dragInfo.liftedIds.length > 1) return;
  const worldW = Math.max(40, Math.round(targetPos.width || 0));
  const worldH = Math.max(24, Math.round(targetPos.height || 0));
  const key = dragInfo.freeformDrag
    ? `ff:${targetNode.id}:${worldW}x${worldH}`
    : `mm:${targetNode.id}:${worldW}x${worldH}:${targetPos.depth || 0}:${targetPos.side || ''}:${targetNode.parent || ''}`;
  if (key === dragInfo._ghostSizeKey) return;
  dragInfo._ghostSizeKey = key;

  const scale = Math.max(0.1, pan.scale || 1);
  const nextScreenW = worldW * scale;
  const nextScreenH = worldH * scale;
  const fx = Number.isFinite(dragInfo.grabFracX) ? dragInfo.grabFracX : 0.5;
  const fy = Number.isFinite(dragInfo.grabFracY) ? dragInfo.grabFracY : 0.5;

  // Preserve any existing live video canvas snapshot before replacing ghost contents
  const prevCanvas = ghostEl.querySelector('canvas.cm-video');
  const scaleWrap = ghostEl.querySelector('.drag-ghost-scale');
  if (scaleWrap && typeof cardMarkup === 'function') {
    const tempWrap = document.createElement('div');
    tempWrap.innerHTML = cardMarkup(
      targetNode,
      { x: 0, y: 0, width: worldW, height: worldH, depth: targetPos.depth || 0, side: targetPos.side },
      new Set()
    );
    const sourceEl = tempWrap.firstElementChild;
    if (sourceEl) {
      const cloned = cloneCardForGhost(sourceEl, targetNode, worldW, 'ghost');
      if (prevCanvas) {
        const placeholderVid = cloned.querySelector('.cm-media-box > div');
        if (placeholderVid && prevCanvas.width > 0 && prevCanvas.height > 0) {
          placeholderVid.replaceWith(prevCanvas);
        }
      }
      scaleWrap.innerHTML = '';
      scaleWrap.style.transform = `scale(${scale})`;
      scaleWrap.appendChild(cloned);
    }
  }

  ghostEl.style.width = `${nextScreenW.toFixed(1)}px`;
  ghostEl.style.height = `${nextScreenH.toFixed(1)}px`;
  dragInfo.cardWidth = nextScreenW;
  dragInfo.cardHeight = nextScreenH;
  dragInfo.grabOffsetX = Math.max(12, Math.min(Math.max(12, nextScreenW - 12), fx * nextScreenW));
  dragInfo.grabOffsetY = Math.max(10, Math.min(Math.max(10, nextScreenH - 10), fy * nextScreenH));

  const cx = dragInfo.lastClientX ?? dragInfo.lastX;
  const cy = dragInfo.lastClientY ?? dragInfo.lastY;
  if (Number.isFinite(cx) && Number.isFinite(cy)) {
    updateGhostTransform(cx, cy, dragInfo);
  }
}

function syncPreviewContainerDecorations(el, target, pos) {
  if (!el || !target || !pos) return;
  if (typeof isPageRoot === 'function' && isPageRoot(target) && pos.gridMeta && Array.isArray(pos.gridMeta.bands)) {
    const divGap = pos.gridMeta.gap || 22;
    el.querySelectorAll('.page-choreo-divider').forEach(divEl => {
      const bi = Number(divEl.dataset.choreoDivWrap);
      const b = pos.gridMeta.bands[bi];
      if (b) {
        const bTop = b.topY !== undefined ? b.topY : (b.oy || 0);
        divEl.style.top = `${Math.max(8, Math.round(bTop - divGap / 2))}px`;
      }
    });
  }
  if (pos.gridMeta && Array.isArray(pos.gridMeta.bands)) {
    const gap = pos.gridMeta.gap || 12;
    const colBands = pos.gridMeta.bands.filter(b => b.kind === 'cols');
    el.querySelectorAll('.cc-row-divider[data-row-layout="grid"], .cc-grid-guide[data-band-idx]').forEach(dEl => {
      const b = colBands.find(cb => Number(cb.colBandIdx) === Number(dEl.dataset.bandIdx));
      const c = Number(dEl.dataset.colIdx !== undefined ? dEl.dataset.colIdx : dEl.dataset.ccGuide);
      if (b && Array.isArray(b.colWidths) && Array.isArray(b.colXs) && c >= 0 && c < b.colCount - 1) {
        const x = Math.round(b.colXs[c] + b.colWidths[c] + gap / 2);
        dEl.style.left = `${x}px`;
        dEl.style.top = `${Math.round(b.topY)}px`;
        dEl.style.height = `${Math.max(0, Math.round(b.bottomY - b.topY))}px`;
      }
    });
  } else if (Array.isArray(pos.rowDividers)) {
    el.querySelectorAll('.cc-row-divider[data-row-layout]').forEach(dEl => {
      const d = pos.rowDividers.find(rd => rd.colIdx === Number(dEl.dataset.colIdx));
      if (d) {
        dEl.style.left = `${d.x}px`;
        dEl.style.top = `${Math.round(d.topY)}px`;
        dEl.style.height = `${Math.max(24, Math.round(d.height))}px`;
      }
    });
  }
}

function syncPreviewCardShape(el, target, pos) {
  if (!el || !target || !pos) return;
  const isStandaloneMedia = typeof isCanvasMedia === 'function' && isCanvasMedia(target) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(target)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)));
  if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || isStandaloneMedia) return;
  const st = effectiveStyle(target);
  const targetIsSvg = usesSvgCard(st, target);
  const targetIsRoot = !(typeof isFreeformMode === 'function' && isFreeformMode()) && target.parent === null && !target._studioCard;
  const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, targetIsSvg, targetIsRoot);
  for (const [k, val] of Object.entries(shapeVars)) el.style.setProperty(k, val);
  if (targetIsSvg) {
    const oldSvg = el.querySelector('.node-shape-svg');
    if (oldSvg) {
      oldSvg.outerHTML = cardShapeSVG(st.shape, pos.width, pos.height, st, targetIsRoot, target.attachments);
    }
  }
}

function getGridBaseBands(ctr, dragInfo) {
  dragInfo._gridBaseCache = dragInfo._gridBaseCache || {};
  if (dragInfo._gridBaseCache[ctr.id]) return dragInfo._gridBaseCache[ctr.id];
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const baseCols = Math.max(2, Math.min(6, Number(cfg.columns) || 2));
  const pad = cfg.pad || 12;
  const gap = cfg.gap || 12;
  const liftedSet = dragInfo.liftedSet || new Set(dragInfo.topDragIds || [dragInfo.id]);
  const origList = dragInfo.originalNodes || nodes;
  const origKids = origList.filter(n => n.parent === ctr.id);
  const initPos = dragInfo.initialPositions || positions;
  const ctrPos = initPos[ctr.id] || positions[ctr.id] || renderedPositions[ctr.id];
  const meta = (ctrPos && ctrPos.gridMeta) || (positions[ctr.id] && positions[ctr.id].gridMeta);
  const fullW = (meta && meta.fullW) || Math.max(baseCols * 210 + (baseCols - 1) * gap, ctrPos ? (ctrPos.width - pad * 2) : (488 - pad * 2));

  // Materialize column assignment before removing lifted items so remaining siblings never shift columns
  let bandRunIdx = 0;
  const remainingSibs = [];
  for (const k of origKids) {
    if (k.gridSpan === 'full') {
      bandRunIdx = 0;
      if (!liftedSet.has(k.id)) {
        remainingSibs.push({ node: k, isFull: true, col: 0, sibIdx: remainingSibs.length });
      }
    } else {
      const col = Number.isInteger(k.gridCol) ? Math.max(0, Math.min(5, k.gridCol)) : (bandRunIdx % baseCols);
      bandRunIdx++;
      if (!liftedSet.has(k.id)) {
        remainingSibs.push({ node: k, isFull: false, col, sibIdx: remainingSibs.length });
      }
    }
  }

  // Partition remaining siblings into alternating full-width bands and multi-column bands
  const bands = [];
  let bandTopY = CONTAINER_HEADER_H + pad;
  let lastBandGap = gap;
  let colBandCounter = 0;
  let i = 0;
  while (i < remainingSibs.length) {
    const entry = remainingSibs[i];
    if (entry.isFull) {
      const h = (initPos[entry.node.id] && initPos[entry.node.id].height) || nodeSize(entry.node).height;
      const w = (initPos[entry.node.id] && initPos[entry.node.id].width) || fullW;
      const oy = bandTopY;
      const nextEntry = remainingSibs[i + 1] || null;
      const stepGap = typeof pageBandStepGap === 'function'
        ? pageBandStepGap(entry.node, nextEntry ? nextEntry.node : null, gap, false)
        : gap;
      bands.push({
        kind: 'full',
        id: entry.node.id,
        sibIdx: entry.sibIdx,
        startSibIdx: entry.sibIdx,
        endSibIdx: entry.sibIdx + 1,
        oy,
        width: w,
        height: h,
        topY: oy,
        bottomY: oy + h,
        gapAfter: stepGap
      });
      bandTopY = oy + h + stepGap;
      lastBandGap = stepGap;
      i++;
    } else {
      const colBandIdx = colBandCounter++;
      const startSibIdx = entry.sibIdx;
      const runItems = [];
      let maxCol = baseCols - 1;
      while (i < remainingSibs.length && !remainingSibs[i].isFull) {
        if (remainingSibs[i].col > maxCol) maxCol = remainingSibs[i].col;
        runItems.push(remainingSibs[i]);
        i++;
      }
      const bandColsCount = Math.max(2, Math.min(6, maxCol + 1));
      const bandMinW = bandColsCount >= 4 ? 148 : 176;
      const bandEffFullW = Math.max(fullW, bandColsCount * bandMinW + (bandColsCount - 1) * gap);
      const rawWeights = (cfg.colWeights && Array.isArray(cfg.colWeights[String(colBandIdx)]) && cfg.colWeights[String(colBandIdx)].length === bandColsCount)
        ? cfg.colWeights[String(colBandIdx)]
        : null;
      const { colWidths, colXs } = typeof computeBentoBandWidths === 'function'
        ? computeBentoBandWidths(bandColsCount, bandEffFullW, gap, pad, rawWeights)
        : { colWidths: Array(bandColsCount).fill(Math.floor((bandEffFullW - gap * (bandColsCount - 1)) / bandColsCount)), colXs: Array.from({ length: bandColsCount }, (_, c) => pad + c * (Math.floor((bandEffFullW - gap * (bandColsCount - 1)) / bandColsCount) + gap)) };

      const colBuckets = Array.from({ length: bandColsCount }, () => []);
      for (const item of runItems) {
        colBuckets[Math.min(bandColsCount - 1, item.col)].push(item);
      }
      const endSibIdx = i;
      const bandCols = Array.from({ length: bandColsCount }, () => []);
      let bandMaxBottom = bandTopY;
      for (let c = 0; c < bandColsCount; c++) {
        let curY = bandTopY;
        let colLastGap = gap;
        for (let ci = 0; ci < colBuckets[c].length; ci++) {
          const item = colBuckets[c][ci];
          const nextItem = colBuckets[c][ci + 1] || null;
          const k = item.node;
          const h = (initPos[k.id] && initPos[k.id].height) || nodeSize(k).height;
          const w = (initPos[k.id] && initPos[k.id].width) || colWidths[c];
          const reqY = Number.isFinite(Number(k.gridY)) ? Math.round(Number(k.gridY)) : null;
          const oy = (reqY !== null && reqY > curY) ? reqY : curY;
          bandCols[c].push({ id: k.id, sibIdx: item.sibIdx, col: c, ox: colXs[c], oy, width: w, height: h, gridY: k.gridY });
          const rkGap = typeof pageBandStepGap === 'function'
            ? pageBandStepGap(k, nextItem ? nextItem.node : null, gap, true)
            : gap;
          curY = oy + h + rkGap;
          colLastGap = rkGap;
        }
        const colBottom = colBuckets[c].length ? (curY - colLastGap) : bandTopY;
        if (colBottom > bandMaxBottom) bandMaxBottom = colBottom;
      }
      bands.push({
        kind: 'cols',
        colBandIdx,
        colCount: bandColsCount,
        colWidths,
        colXs,
        startSibIdx,
        endSibIdx,
        topY: bandTopY,
        bottomY: bandMaxBottom,
        cols: bandCols,
        gapAfter: gap
      });
      bandTopY = bandMaxBottom + gap;
      lastBandGap = gap;
    }
  }

  const maxBottom = remainingSibs.length ? (bandTopY - lastBandGap) : (CONTAINER_HEADER_H + pad);
  const res = { cols: baseCols, fullW, pad, gap, bands, remainingCount: remainingSibs.length, maxBottom };
  dragInfo._gridBaseCache[ctr.id] = res;
  return res;
}

function computeGridDropTarget(ctr, worldX, worldY, dragInfo) {
  const initCtrPos = dragInfo.initialPositions?.[ctr.id];
  const ctrPos = initCtrPos || positions[ctr.id] || renderedPositions[ctr.id];
  const base = getGridBaseBands(ctr, dragInfo);
  const { cols, fullW, pad, gap, bands, remainingCount, maxBottom } = base;
  const ctrX = ctrPos ? ctrPos.x : 0;
  const ctrY = ctrPos ? ctrPos.y : 0;

  const localX = worldX - ctrX;
  const relX = localX - pad;
  const colW = Math.max(210, Math.floor((fullW - gap * (cols - 1)) / cols));
  const fallbackGridCol = Math.max(0, Math.min(cols - 1, Math.floor(relX / (colW + gap))));
  const scale = Math.max(0.1, pan.scale || 1);
  const dragH = Math.round((dragInfo.cardHeight || 80) / scale);
  const localPointerY = worldY - ctrY;
  const ghostTopLocalY = Math.round(localPointerY - (dragInfo.grabOffsetY || 0) / scale);

  const primaryId = (dragInfo.topDragIds && dragInfo.topDragIds[0]) || dragInfo.id;
  const origDragged = node(primaryId, dragInfo.originalNodes);
  const isDraggingSection = Boolean(
    dragInfo.toolbarKind === 'section' ||
    (origDragged && typeof isPageSection === 'function' && isPageSection(origDragged))
  );
  const isDraggingFull = Boolean(isDraggingSection || (origDragged && origDragged.gridSpan === 'full'));

  if (!bands.length) {
    return isDraggingFull
      ? { gridSpan: 'full', gridCol: 0, insertSibIdx: 0, gridY: null }
      : { gridSpan: 1, gridCol: fallbackGridCol, insertSibIdx: 0, gridY: null };
  }

  // Page Sections always remain full-width horizontal strips between Page bands
  if (isDraggingSection) {
    let insertSibIdx = remainingCount;
    for (const b of bands) {
      if (localPointerY < (b.topY + b.bottomY) / 2) {
        insertSibIdx = b.startSibIdx;
        break;
      }
    }
    return { gridSpan: 'full', gridCol: 0, insertSibIdx, gridY: null };
  }

  // Side-edge drop onto any full-width band splits it into adjacent Bento columns (tight enter zone + hysteresis exit)
  const prevGt = dragInfo.freeformPreviewTarget?.containerId === ctr.id ? dragInfo.freeformPreviewTarget.gridTarget : null;
  const fullEnterEdgeW = Math.max(40, Math.min(68, Math.round(fullW * 0.08)));
  for (const b of bands) {
    if (b.kind !== 'full') continue;
    const bandNode = b.id ? node(b.id, dragInfo.originalNodes) : null;
    if (bandNode && typeof isPageSection === 'function' && isPageSection(bandNode)) continue;
    const vPad = Math.min(10, Math.max(2, b.height * 0.12));
    if (localPointerY >= b.topY + vPad && localPointerY <= b.bottomY - vPad) {
      const samePartner = prevGt?.makePartnerCol?.id === b.id;
      const edgeW = samePartner ? (fullEnterEdgeW + 28) : fullEnterEdgeW;
      let side = null;
      if (localX <= pad + edgeW && (!samePartner || prevGt.gridCol === 0)) side = 'left';
      else if (localX >= pad + fullW - edgeW && (!samePartner || prevGt.gridCol === 1)) side = 'right';
      if (side) {
        return {
          gridSpan: 1,
          gridCol: side === 'right' ? 1 : 0,
          insertSibIdx: b.sibIdx + (side === 'right' ? 1 : 0),
          makePartnerCol: { id: b.id, col: side === 'right' ? 0 : 1 },
          gridY: null,
          _edgeHint: { x: ctrX + (side === 'right' ? (pad + fullW + 4) : (pad - 4)), y: ctrY + b.topY, height: b.height }
        };
      }
    }
  }

  // Full-width items keep full span between bands / over full bands, but enter column bands when hovered inside their interior
  if (isDraggingFull) {
    const insideColsBand = bands.find(b =>
      b.kind === 'cols' &&
      localPointerY > b.topY + 14 &&
      localPointerY < b.bottomY - 14
    );
    if (!insideColsBand) {
      let insertSibIdx = remainingCount;
      for (const b of bands) {
        if (localPointerY < (b.topY + b.bottomY) / 2) {
          insertSibIdx = b.startSibIdx;
          break;
        }
      }
      return { gridSpan: 'full', gridCol: 0, insertSibIdx, gridY: null };
    }
  }

  // Locate target multi-column band
  let targetColsBand = null;
  let newBandInsertSibIdx = null;
  for (let bi = 0; bi < bands.length; bi++) {
    const b = bands[bi];
    const nextB = bands[bi + 1] || null;
    const upperBound = nextB ? (b.bottomY + nextB.topY) / 2 : Infinity;
    if (localPointerY <= upperBound) {
      if (b.kind === 'cols') {
        targetColsBand = b;
      } else {
        const midY = (b.topY + b.bottomY) / 2;
        if (localPointerY < midY) {
          const prevB = bands[bi - 1] || null;
          if (prevB && prevB.kind === 'cols') targetColsBand = prevB;
          else newBandInsertSibIdx = b.startSibIdx;
        } else {
          if (nextB && nextB.kind === 'cols') targetColsBand = nextB;
          else newBandInsertSibIdx = b.endSibIdx;
        }
      }
      break;
    }
  }

  if (!targetColsBand) {
    const keepFull = typeof isPageRoot === 'function' && isPageRoot(ctr);
    return {
      gridSpan: keepFull ? 'full' : 1,
      gridCol: keepFull ? 0 : fallbackGridCol,
      insertSibIdx: newBandInsertSibIdx !== null ? newBandInsertSibIdx : remainingCount,
      gridY: null
    };
  }

  const bCols = targetColsBand.colCount || cols;
  let gridCol = bCols - 1;
  const prevCol = (dragInfo.freeformPreviewTarget?.kind === 'grid' &&
    dragInfo.freeformPreviewTarget?.containerId === ctr.id &&
    !prevGt?.makePartnerCol &&
    !prevGt?.insertNewCol &&
    Number.isInteger(prevGt?.gridCol))
    ? prevGt.gridCol
    : null;
  for (let c = 0; c < bCols; c++) {
    let rightBound = (c < bCols - 1)
      ? (targetColsBand.colXs[c] + targetColsBand.colWidths[c] + gap / 2)
      : Infinity;
    if (prevCol !== null && c < bCols - 1) {
      if (prevCol === c) rightBound += 8;
      else if (prevCol === c + 1) rightBound -= 8;
    }
    if (localX <= rightBound) {
      gridCol = c;
      break;
    }
  }
  gridCol = Math.max(0, Math.min(bCols - 1, gridCol));

  // Side-edge drop beside any column item expands this band dynamically (up to 6 columns, tight enter zone + hysteresis)
  const colLeft = targetColsBand.colXs[gridCol];
  const colW_c = targetColsBand.colWidths[gridCol];
  const colRight = colLeft + colW_c;
  const colSibs = targetColsBand.cols[gridCol] || [];
  const hitItem = colSibs.find(s => localPointerY >= s.oy - 4 && localPointerY <= s.oy + s.height + 4);
  if (hitItem) {
    const vPad = Math.min(10, Math.max(2, hitItem.height * 0.12));
    if (localPointerY >= hitItem.oy + vPad && localPointerY <= hitItem.oy + hitItem.height - vPad) {
      const sameInsertCol = Boolean(prevGt?.insertNewCol && prevGt.colBandIdx === targetColsBand.colBandIdx);
      const baseEdgeW = Math.max(26, Math.min(48, Math.round(colW_c * 0.12)));
      const edgeW = sameInsertCol ? (baseEdgeW + 20) : baseEdgeW;
      let side = null;
      if (localX <= colLeft + edgeW) side = 'left';
      else if (localX >= colRight - edgeW) side = 'right';
      if (side) {
        if (side === 'left') {
          if (gridCol > 0 && targetColsBand.cols[gridCol - 1].length === 0) {
            return { gridSpan: 1, gridCol: gridCol - 1, insertSibIdx: targetColsBand.endSibIdx, gridY: null };
          }
          if (bCols < 6) {
            return {
              gridSpan: 1,
              gridCol,
              insertNewCol: true,
              bandStartSibIdx: targetColsBand.startSibIdx,
              bandEndSibIdx: targetColsBand.endSibIdx,
              colBandIdx: targetColsBand.colBandIdx,
              insertSibIdx: hitItem.sibIdx,
              gridY: null,
              _edgeHint: { x: ctrX + colLeft - 4, y: ctrY + hitItem.oy, height: hitItem.height }
            };
          }
        } else {
          if (gridCol + 1 < bCols && targetColsBand.cols[gridCol + 1].length === 0) {
            return { gridSpan: 1, gridCol: gridCol + 1, insertSibIdx: targetColsBand.endSibIdx, gridY: null };
          }
          if (bCols < 6) {
            return {
              gridSpan: 1,
              gridCol: gridCol + 1,
              insertNewCol: true,
              bandStartSibIdx: targetColsBand.startSibIdx,
              bandEndSibIdx: targetColsBand.endSibIdx,
              colBandIdx: targetColsBand.colBandIdx,
              insertSibIdx: hitItem.sibIdx + 1,
              gridY: null,
              _edgeHint: { x: ctrX + colRight + 4, y: ctrY + hitItem.oy, height: hitItem.height }
            };
          }
        }
      }
    }
  }

  let insertColIdx = 0;
  for (const s of colSibs) {
    if (localPointerY > s.oy + s.height / 2) insertColIdx++;
  }
  const insertSibIdx = insertColIdx < colSibs.length
    ? colSibs[insertColIdx].sibIdx
    : targetColsBand.endSibIdx;

  const prevSib = insertColIdx > 0 ? colSibs[insertColIdx - 1] : null;
  const nextSib = insertColIdx < colSibs.length ? colSibs[insertColIdx] : null;
  const tightY = prevSib ? (prevSib.oy + prevSib.height + gap) : targetColsBand.topY;

  let gridY = null;
  const desiredY = Math.max(tightY, ghostTopLocalY);
  if (desiredY > tightY + 26) {
    // Magnetic alignment to card tops/bottoms in adjacent columns within this band
    let snappedY = null;
    let bestDelta = 15;
    for (let c = 0; c < bCols; c++) {
      if (c === gridCol) continue;
      for (const other of targetColsBand.cols[c]) {
        const topDelta = Math.abs(desiredY - other.oy);
        if (topDelta < bestDelta) {
          bestDelta = topDelta;
          snappedY = other.oy;
        }
        const botAligned = other.oy + other.height - dragH;
        const botDelta = Math.abs(desiredY - botAligned);
        if (botAligned >= tightY + 26 && botDelta < bestDelta) {
          bestDelta = botDelta;
          snappedY = Math.round(botAligned);
        }
      }
    }
    if (snappedY === null) {
      snappedY = Math.round((desiredY - targetColsBand.topY) / 16) * 16 + targetColsBand.topY;
    }
    const isLastBand = targetColsBand === bands[bands.length - 1];
    const bandBottom = isLastBand
      ? Math.max(targetColsBand.bottomY, maxBottom, ctrPos ? (ctrPos.height - pad) : targetColsBand.bottomY)
      : targetColsBand.bottomY;
    const maxOpenY = nextSib
      ? Math.max(tightY + 28, nextSib.oy - dragH - gap)
      : Math.max(tightY + 28, Math.round(bandBottom - dragH));
    if (!nextSib || snappedY <= nextSib.oy - gap) {
      const clamped = Math.max(tightY + 28, Math.min(Math.max(maxOpenY, tightY + 28), snappedY));
      if (clamped > tightY + 24 && (bandBottom > tightY + 40 || (nextSib && nextSib.oy > tightY + dragH + gap + 24))) {
        gridY = clamped;
      }
    }
  }

  return { gridSpan: 1, gridCol, insertSibIdx, gridY };
}

function getColumnBaseSibs(ctr, dragInfo) {
  dragInfo._colBaseCache = dragInfo._colBaseCache || {};
  if (dragInfo._colBaseCache[ctr.id]) return dragInfo._colBaseCache[ctr.id];
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const pad = Number.isFinite(Number(cfg.pad)) ? Number(cfg.pad) : 12;
  const gap = Number.isFinite(Number(cfg.gap)) ? Number(cfg.gap) : 12;
  const liftedSet = dragInfo.liftedSet || new Set(dragInfo.topDragIds || [dragInfo.id]);
  const origList = dragInfo.originalNodes || nodes;
  const initPos = dragInfo.initialPositions || positions;
  const ctrPos = initPos[ctr.id] || positions[ctr.id] || renderedPositions[ctr.id];
  const ctrX = ctrPos ? ctrPos.x : 0;
  const ctrY = ctrPos ? ctrPos.y : 0;
  const ctrW = ctrPos ? ctrPos.width : 300;
  const innerW = Math.max(80, ctrW - pad * 2);

  const sibs = [];
  let curY = CONTAINER_HEADER_H + pad;
  const origKids = origList.filter(n => n.parent === ctr.id && !liftedSet.has(n.id));
  origKids.forEach((k, sibIdx) => {
    const kp = initPos[k.id] || positions[k.id];
    const h = (kp && kp.height) || nodeSize(k).height;
    const w = isCanvasContainer(k) ? ((kp && kp.width) || nodeSize(k).width) : innerW;
    sibs.push({
      id: k.id,
      sibIdx,
      isContainer: isCanvasContainer(k),
      x: ctrX + pad,
      y: ctrY + curY,
      oy: curY,
      width: w,
      height: h
    });
    curY += h + gap;
  });

  const res = { pad, gap, ctrX, ctrY, ctrW, innerW, sibs };
  dragInfo._colBaseCache[ctr.id] = res;
  return res;
}

function computeColumnSideDropTarget(ctr, worldX, worldY, dragInfo) {
  if (typeof isSectionColumn === 'function' && isSectionColumn(ctr)) return null;
  const base = getColumnBaseSibs(ctr, dragInfo);
  const { pad, ctrX, ctrW, sibs } = base;
  if (!sibs.length) return null;

  let hit = null;
  for (const s of sibs) {
    if (worldY >= s.y - 4 && worldY <= s.y + s.height + 4) {
      hit = s;
      break;
    }
  }
  if (!hit) return null;

  const prevGt = dragInfo.freeformPreviewTarget?.containerId === ctr.id ? dragInfo.freeformPreviewTarget.gridTarget : null;
  const samePartner = Boolean(prevGt?.promoteColumnToGrid && prevGt.sidePartnerId === hit.id);

  let side = null;
  const rightSpace = (ctrX + ctrW - pad) - (hit.x + hit.width);
  if (rightSpace >= 40 && worldX >= hit.x + hit.width - 14) {
    // Open blank space directly beside a narrower item (e.g. next to a nested container)
    side = 'right';
  } else {
    // Tight deliberate left/right edge zone (+ hysteresis exit margin when already open)
    const vPad = Math.min(10, Math.max(2, hit.height * 0.12));
    if (worldY >= hit.y + vPad && worldY <= hit.y + hit.height - vPad) {
      const enterEdgeW = Math.max(28, Math.min(48, Math.round(hit.width * 0.12)));
      const edgeW = samePartner ? (enterEdgeW + 24) : enterEdgeW;
      if (worldX >= hit.x + hit.width - edgeW && (!samePartner || prevGt.gridCol === 1)) side = 'right';
      else if (worldX <= hit.x + edgeW && (!samePartner || prevGt.gridCol === 0)) side = 'left';
    }
  }
  if (!side) return null;

  return {
    promoteColumnToGrid: true,
    sidePartnerId: hit.id,
    sidePartnerCol: side === 'right' ? 0 : 1,
    gridCol: side === 'right' ? 1 : 0,
    insertSibIdx: hit.sibIdx + (side === 'right' ? 1 : 0),
    gridY: null,
    gridSpan: 1,
    _edgeHint: { x: side === 'right' ? (hit.x + hit.width + 4) : (hit.x - 4), y: hit.y, height: hit.height }
  };
}

function computeContainerInsertIndex(ctr, worldX, worldY, dragInfo) {
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const liftedSet = dragInfo.liftedSet || new Set(dragInfo.topDragIds || [dragInfo.id]);
  const primaryId = (dragInfo.topDragIds && dragInfo.topDragIds[0]) || dragInfo.id;
  const sameCtr = Boolean(
    dragInfo.freeformPreviewTarget &&
    dragInfo.freeformPreviewTarget.kind === 'structured' &&
    dragInfo.freeformPreviewTarget.containerId === ctr.id
  );
  const prevIdx = sameCtr ? dragInfo.freeformPreviewTarget.insertIndex : null;

  // Hysteresis: if cursor is still inside the currently opened slot rect, keep the same index (zero jitter)
  if (sameCtr) {
    const slotPos = positions[primaryId];
    if (slotPos && worldX >= slotPos.x && worldX <= slotPos.x + slotPos.width && worldY >= slotPos.y && worldY <= slotPos.y + slotPos.height) {
      return prevIdx;
    }
  }

  const siblings = children(ctr.id).filter(c => !liftedSet.has(c.id));
  if (!siblings.length) return 0;

  if (cfg.layout === 'row' || cfg.layout === 'split') {
    let idx = 0;
    for (const s of siblings) {
      const p = positions[s.id];
      if (!p) continue;
      if (worldX > p.x + p.width / 2) idx++;
    }
    return idx;
  }

  // Default: vertical stack column
  let idx = 0;
  for (const s of siblings) {
    const p = positions[s.id];
    if (!p) continue;
    if (worldY > p.y + p.height / 2) idx++;
  }
  return idx;
}

function clearFreeformColHint(dragInfo) {
  if (dragInfo && dragInfo.colEdgeDwell) {
    if (dragInfo.colEdgeDwell.timer) clearTimeout(dragInfo.colEdgeDwell.timer);
    dragInfo.colEdgeDwell = null;
  }
  const hintEl = $('#freeform-col-hint');
  if (hintEl) hintEl.remove();
}

function showFreeformColHint(hint) {
  const nodesEl = $('#nodes');
  if (!hint || !nodesEl) return;
  let hintEl = $('#freeform-col-hint');
  if (!hintEl) {
    hintEl = document.createElement('div');
    hintEl.id = 'freeform-col-hint';
    hintEl.className = 'freeform-col-hint';
    hintEl.setAttribute('aria-hidden', 'true');
    nodesEl.appendChild(hintEl);
  }
  hintEl.style.transform = `translate3d(${Math.round(hint.x)}px,${Math.round(hint.y)}px,0)`;
  hintEl.style.height = `${Math.max(24, Math.round(hint.height))}px`;
}

function gateColumnSplitPreview(dragInfo, key, hint, onCommit, commitTarget = null) {
  if (dragInfo.freeformPreviewKey === key) {
    clearFreeformColHint(dragInfo);
    return true;
  }
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const dwell = dragInfo.colEdgeDwell;
  if (dwell && dwell.key === key) {
    if (commitTarget) dwell.commitTarget = commitTarget;
    if (now - dwell.since >= 140) {
      clearFreeformColHint(dragInfo);
      return true;
    }
    if (hint) showFreeformColHint(hint);
    return false;
  }
  clearFreeformColHint(dragInfo);
  if (hint) showFreeformColHint(hint);
  dragInfo.colEdgeDwell = {
    key,
    since: now,
    commitTarget,
    timer: setTimeout(() => {
      if (dragState !== dragInfo || !dragInfo.active || dragInfo.colEdgeDwell?.key !== key) return;
      clearFreeformColHint(dragInfo);
      onCommit();
    }, 150)
  };
  return false;
}

function clearFreeformDropIndicators() {
  $$('#nodes .node.is-container-drop-target, #nodes .node.is-col-split-active').forEach(el => {
    el.classList.remove('is-container-drop-target', 'is-col-split-active');
  });
  $$('#nodes .node.is-media-drop-target').forEach(el => el.classList.remove('is-media-drop-target'));
  if (dragState) {
    clearMediaNodeDropPreview(dragState);
    clearFreeformColHint(dragState);
  } else {
    clearFreeformColHint(null);
  }
  const slotEl = $('#freeform-drop-slot');
  if (slotEl) slotEl.remove();
  removeFreeformMeasureProbe();
}

function hitTableCellAtClient(clientX, clientY, excludeSet = null) {
  const cells = $$('#nodes [data-table-cell]');
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell = cells[i];
    const ownerCard = cell.closest('.node');
    if (!ownerCard || ownerCard.classList.contains('card-projection') || ownerCard.classList.contains('is-freeform-lifted')) continue;
    const ownerId = ownerCard.dataset.id;
    if (!ownerId || (excludeSet && excludeSet.has(ownerId))) continue;
    const r = cell.getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return cell;
    }
  }
  return null;
}

function clearTableCellDropTargets() {
  $$('#nodes [data-table-cell].is-cell-drop-target').forEach(el => el.classList.remove('is-cell-drop-target'));
}

function hitStrictCardMediaTarget(clientX, clientY, excludeSet = null) {
  const els = $$('#nodes .node');
  for (let i = els.length - 1; i >= 0; i--) {
    const el = els[i];
    if (el.classList.contains('card-projection') || el.classList.contains('is-freeform-lifted')) continue;
    if (el.dataset.canvasContainer === '1' || el.dataset.canvasMedia === '1' || el.dataset.pageBlock === '1' || el.classList.contains('is-page-root')) continue;
    const id = el.dataset.id;
    if (!id || (excludeSet && excludeSet.has(id))) continue;
    const r = el.getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return el;
    }
  }
  return null;
}

function shouldPreferContainerSideOverCardDrop(hoverCard, clientX, clientY, world, dragInfo) {
  if (!hoverCard || !hoverCard.dataset.id) return false;
  const origCard = node(hoverCard.dataset.id, dragInfo.originalNodes);
  if (!origCard || !origCard.parent) return false;
  const parentCtr = node(origCard.parent, dragInfo.originalNodes);
  if (!parentCtr || !isCanvasContainer(parentCtr)) return false;
  const layoutMode = parentCtr.container?.layout || 'column';
  if (layoutMode !== 'grid' && layoutMode !== 'column') return false;
  const r = hoverCard.getBoundingClientRect();
  const edgeBandX = Math.min(68, Math.max(28, Math.round(r.width * 0.12)));
  const vMargin = Math.min(12, Math.max(2, Math.round(r.height * 0.12)));
  const inVertBand = clientY >= r.top + vMargin && clientY <= r.bottom - vMargin;
  if (!inVertBand) return false;
  const nearSideEdge = (clientX - r.left) <= edgeBandX || (r.right - clientX) <= edgeBandX;
  if (!nearSideEdge) return false;
  if (layoutMode === 'grid') {
    const gt = computeGridDropTarget(parentCtr, world.x, world.y, dragInfo);
    return Boolean(gt && (gt.makePartnerCol || gt.insertNewCol));
  }
  const st = computeColumnSideDropTarget(parentCtr, world.x, world.y, dragInfo);
  return Boolean(st);
}

function snapFreeformNodesImmediate(dragInfo) {
  cancelDragAnim();
  const liftedSet = dragInfo?.liftedSet || new Set(dragInfo?.liftedIds || []);
  $$('#nodes .node[data-id]').forEach(el => {
    const id = el.dataset.id;
    if (!id || liftedSet.has(id)) return;
    el.classList.remove('is-dragging-raf');
    const pos = positions[id];
    if (!pos) return;
    el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    el.style.width = `${pos.width}px`;
    if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
      el.style.height = `${pos.height}px`;
      el.style.minHeight = `${pos.height}px`;
    }
  });
  renderedPositions = structuredClone(positions);
}

function clearMediaNodeDropPreview(dragInfo) {
  clearTableCellDropTargets();
  const st = dragInfo?.mediaDropPreview;
  if (!st) return;
  st.active = false;
  if (typeof clearProjection === 'function') clearProjection(st);
  if (st.hoverCardEl) {
    st.hoverCardEl.classList.remove('is-media-drop-target');
    st.hoverCardEl = null;
  }
  if (ghostEl) ghostEl.classList.remove('is-media-insert-ghost');
  $$('#nodes .node.is-media-drop-target').forEach(el => el.classList.remove('is-media-drop-target'));
}

function syncFreeformDropSlot(dragInfo, activeCtrId, showSlot) {
  const gt = dragInfo?.freeformPreviewTarget?.gridTarget || null;
  const colSplitActive = Boolean(gt && (gt.makePartnerCol || gt.insertNewCol || gt.promoteColumnToGrid));
  $$('#nodes .node.is-canvas-container').forEach(el => {
    const isTarget = Boolean(activeCtrId && el.dataset.id === activeCtrId);
    el.classList.toggle('is-container-drop-target', isTarget);
    el.classList.toggle('is-col-split-active', isTarget && colSplitActive);
  });
  const nodesEl = $('#nodes');
  let slotEl = $('#freeform-drop-slot');
  const primaryId = (dragInfo.topDragIds && dragInfo.topDragIds[0]) || dragInfo.id;
  if (!showSlot || !activeCtrId || !nodesEl) {
    if (slotEl) slotEl.remove();
    // Automatically size floating ghost to its exact open-canvas / free-container dropped size
    if (primaryId) {
      const targetNode = node(primaryId) || node(primaryId, dragInfo.originalNodes);
      const targetPos = positions[primaryId] || dragInfo.initialPositions?.[primaryId];
      if (targetNode && targetPos) syncGhostToTargetSize(dragInfo, targetNode, targetPos);
    }
    return;
  }
  const sp = positions[primaryId];
  if (!sp) {
    if (slotEl) slotEl.remove();
    return;
  }
  const dragNode = node(primaryId) || node(primaryId, dragInfo.originalNodes);
  if (dragNode) {
    syncGhostToTargetSize(dragInfo, dragNode, sp);
  }
  if (!slotEl) {
    slotEl = document.createElement('div');
    slotEl.id = 'freeform-drop-slot';
    slotEl.className = 'freeform-drop-slot';
    slotEl.setAttribute('aria-hidden', 'true');
    nodesEl.appendChild(slotEl);
  }
  const isPageBlk = Boolean(dragNode && typeof isPageTextBlock === 'function' && isPageTextBlock(dragNode));
  slotEl.classList.toggle('is-page-block-slot', isPageBlk);
  const isSingleDrag = !(dragInfo.liftedIds && dragInfo.liftedIds.length > 1);
  if (isSingleDrag && dragNode && typeof cardMarkup === 'function') {
    const slotKey = `${dragNode.id}:${Math.round(sp.width)}x${Math.round(sp.height)}:${dragNode.parent || ''}:${sp.depth || 0}:${sp.side || 0}`;
    if (slotEl.dataset.previewKey !== slotKey) {
      slotEl.dataset.previewKey = slotKey;
      const inner = document.createElement('div');
      inner.className = 'ff-slot-preview-inner';
      inner.innerHTML = cardMarkup(
        dragNode,
        { x: 0, y: 0, width: Math.round(sp.width), height: Math.round(sp.height), depth: sp.depth || 0, side: sp.side || 0 },
        new Set()
      );
      inner.querySelectorAll('[data-id]').forEach(el => el.removeAttribute('data-id'));
      inner.querySelectorAll('.fold-btn, .node-quick-add, .resize-handle, .under-header-preview, .pickup-surface, .cc-row-divider, .ls-video-trimbar, .ls-video-corner, .ls-video-surface, .cm-empty-close').forEach(el => el.remove());
      inner.querySelectorAll('video, iframe').forEach(media => {
        const ph = document.createElement('div');
        ph.style.cssText = 'width:100%;height:100%;background:#0d1016;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.62);font-size:12px;font-weight:600;';
        ph.textContent = media.tagName === 'VIDEO' ? 'Video' : 'Embed';
        media.replaceWith(ph);
      });
      inner.querySelectorAll('svg [id]').forEach(el => {
        const oldId = el.getAttribute('id');
        if (!oldId) return;
        const nextId = `slot_${oldId}`;
        el.setAttribute('id', nextId);
        inner.querySelectorAll('svg [fill], svg [mask]').forEach(refEl => {
          ['fill', 'mask'].forEach(attr => {
            const v = refEl.getAttribute(attr);
            if (v && v.includes(`#${oldId}`)) {
              refEl.setAttribute(attr, v.replaceAll(`#${oldId}`, `#${nextId}`));
            }
          });
        });
      });
      inner.querySelectorAll('.node').forEach(el => {
        el.classList.remove('selected', 'is-editing-any', 'is-drag-placeholder', 'is-freeform-lifted', 'is-resizing', 'just-settled');
        delete el.dataset.pickupDepth;
        delete el.dataset.cardPressed;
        delete el.dataset.cardHeld;
      });
      slotEl.innerHTML = '';
      slotEl.appendChild(inner);
    }
  } else if (slotEl.dataset.previewKey) {
    slotEl.dataset.previewKey = '';
    slotEl.innerHTML = '';
  }
  slotEl.style.transform = `translate3d(${sp.x}px,${sp.y}px,0)`;
  slotEl.style.width = `${sp.width}px`;
  slotEl.style.height = `${sp.height}px`;
  slotEl.style.zIndex = String(3 + (sp.depth || 0));
}

function applyFreeformContainerPreview(dragInfo, activeCtrId, showSlot) {
  syncFreeformDropSlot(dragInfo, activeCtrId, showSlot);
  const liftedSet = dragInfo.liftedSet || new Set(dragInfo.liftedIds || []);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const elMap = {};
  $$('#nodes .node[data-id]').forEach(el => {
    const id = el.dataset.id;
    if (id && !liftedSet.has(id)) elMap[id] = el;
  });

  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    cancelDragAnim();
    for (const [id, pos] of Object.entries(positions)) {
      const el = elMap[id];
      if (!el) continue;
      const target = node(id);
      el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
      el.style.width = `${pos.width}px`;
      if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
        el.style.height = `${pos.height}px`;
        el.style.minHeight = `${pos.height}px`;
        if (el.classList.contains('is-frameless-audio-object')) {
          const vsBaseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
          el.style.setProperty('--vs-scale', String((pos.width / vsBaseW).toFixed(4)));
        }
        syncPreviewContainerDecorations(el, target, pos);
      } else {
        el.style.minHeight = `${pos.height}px`;
        syncPreviewCardShape(el, target, pos);
      }
    }
    renderedPositions = structuredClone(positions);
    return;
  }

  cancelDragAnim();
  const fromPos = {};
  for (const [id, to] of Object.entries(positions)) {
    if (liftedSet.has(id)) continue;
    fromPos[id] = renderedPositions[id] ? { ...renderedPositions[id] } : { ...to };
    const el = elMap[id];
    if (el) el.classList.add('is-dragging-raf');
  }
  const targetSnapshot = structuredClone(positions);
  const startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const duration = 215;

  function step(now) {
    const elapsed = (now || Date.now()) - startTime;
    const rawT = Math.min(1, Math.max(0, elapsed / duration));
    const ease = 1 - Math.pow(1 - rawT, 3.5);
    const framePos = structuredClone(targetSnapshot);

    for (const [id, to] of Object.entries(targetSnapshot)) {
      if (liftedSet.has(id)) continue;
      const fr = fromPos[id] || to;
      const ix = fr.x + (to.x - fr.x) * ease;
      const iy = fr.y + (to.y - fr.y) * ease;
      const iw = fr.width + (to.width - fr.width) * ease;
      const ih = fr.height + (to.height - fr.height) * ease;
      framePos[id] = { ...to, x: ix, y: iy, width: iw, height: ih };
      const el = elMap[id];
      if (el) {
        el.style.transform = `translate3d(${ix.toFixed(2)}px,${iy.toFixed(2)}px,0)`;
        el.style.width = `${iw.toFixed(1)}px`;
        if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
          el.style.height = `${ih.toFixed(1)}px`;
          el.style.minHeight = `${ih.toFixed(1)}px`;
          if (el.classList.contains('is-frameless-audio-object')) {
            const vsBaseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
            el.style.setProperty('--vs-scale', String((iw / vsBaseW).toFixed(4)));
          }
        } else if (Math.abs(fr.height - to.height) > 0.5) {
          el.style.minHeight = `${ih.toFixed(1)}px`;
        }
      }
    }

    renderedPositions = framePos;
    if (rawT < 1) {
      dragAnimFrame = requestAnimationFrame(step);
    } else {
      dragAnimFrame = 0;
      renderedPositions = structuredClone(targetSnapshot);
      for (const [id, el] of Object.entries(elMap)) {
        if (!el) continue;
        el.classList.remove('is-dragging-raf');
        const to = targetSnapshot[id];
        const target = node(id);
        if (to && target) {
          if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
            syncPreviewContainerDecorations(el, target, to);
          } else {
            syncPreviewCardShape(el, target, to);
          }
        }
      }
    }
  }
  dragAnimFrame = requestAnimationFrame(step);
}

function syncLiveResizeDOM(resizedId) {
  const edgesEl = $('#edges');
  if (edgesEl) edgesEl.innerHTML = edgesMarkup(positions);
  $$('#nodes .node').forEach(el => {
    const id = el.dataset.id;
    const pos = positions[id];
    if (!pos) return;
    const target = node(id);
    el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    const isStandaloneMedia = target && isCanvasMedia(target) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(target)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)));
    if (target && (isCanvasContainer(target) || isStandaloneMedia)) {
      el.style.width = `${pos.width}px`;
      el.style.height = `${pos.height}px`;
      el.style.minHeight = `${pos.height}px`;
      if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)) {
        const vsBaseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
        el.style.setProperty('--vs-scale', String((pos.width / vsBaseW).toFixed(4)));
      }
      return;
    }
    const prevDomW = Number.parseFloat(el.style.width) || 0;
    const freeformChild = isFreeformMode() && target && target.parent !== null;
    if (freeformChild) {
      el.style.width = `${pos.width}px`;
    }
    if ((id === resizedId || (freeformChild && Math.abs(prevDomW - pos.width) > 0.5)) && target) {
      const st = effectiveStyle(target);
      const isRootTarget = !isFreeformMode() && target.parent === null && !target._studioCard;
      el.style.width = `${pos.width}px`;
      if (id === resizedId) el.style.minHeight = `${pos.height}px`;
      const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, usesSvgCard(st, target), isRootTarget);
      for (const [k, val] of Object.entries(shapeVars)) el.style.setProperty(k, val);
      if (usesSvgCard(st, target)) {
        const oldSvg = el.querySelector('.node-shape-svg');
        if (oldSvg) {
          oldSvg.outerHTML = cardShapeSVG(st.shape, pos.width, pos.height, st, isRootTarget, target.attachments);
        }
      }
      if (id === resizedId) {
        const foldEl = el.querySelector('.fold-btn');
        if (foldEl) {
          foldEl.setAttribute('style', foldPosStyleFor(pos));
        }
      }
    }
  });
  if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
}

function beginToolbarFreeformDrag(specStr, moveEvent) {
  if (!isFreeformMode() || !specStr || !moveEvent) return false;
  if (dragState) cleanupDrag(true);
  closeOverlays();
  if (editingNodeId) commitInlineEdit(true);
  if (editingNoteId) commitNoteEdit(true);

  const [kind, sub] = String(specStr).split(':');
  const newId = uid();
  const world = screenToWorld(moveEvent.clientX, moveEvent.clientY);

  let newNode = null;
  let extraSubtreeNodes = [];
  if (kind === 'section' && typeof createPageSectionSubtree === 'function') {
    const built = createPageSectionSubtree(sub || 'cols2', { parentId: null, x: 0, y: 0 });
    newNode = built.root;
    extraSubtreeNodes = built.extraNodes || [];
  } else if (kind === 'media') {
    const mediaType = ['image', 'video', 'audio', 'pdf', 'embed', 'gallery'].includes(sub) ? sub : 'image';
    const mediaCfg = normalizeCanvasMediaConfig({ mediaType });
    const mediaLabelMap = { image: 'Photo', video: 'Video', audio: 'Audio', pdf: 'PDF', embed: 'Embed', gallery: 'Gallery' };
    newNode = normalizeNode({
      id: newId,
      parent: null,
      nodeKind: 'media',
      media: mediaCfg,
      x: 0,
      y: 0,
      title: mediaLabelMap[mediaType] || 'Media',
      subtitle: '',
      mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
    });
  } else if (kind === 'container') {
    const presetId = sub || 'column';
    const preset = CANVAS_CONTAINER_PRESETS.find(p => p.id === presetId) || CANVAS_CONTAINER_PRESETS[0];
    newNode = normalizeNode({
      id: newId,
      parent: null,
      nodeKind: 'container',
      container: { ...preset.container },
      x: 0,
      y: 0,
      title: preset.title,
      subtitle: '',
      mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
    });
  } else if (kind === 'table') {
    const preset = typeof buildTablePreset === 'function' ? buildTablePreset(sub || 'basic') : { title: 'Table', table: defaultMiniTable() };
    newNode = normalizeNode({
      id: newId,
      parent: null,
      x: 0,
      y: 0,
      title: '',
      subtitle: '',
      standaloneTable: true,
      table: preset.table,
      blockOrder: ['table'],
      style: { customWidth: 340 },
      mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
    });
  } else {
    newNode = normalizeNode({
      id: newId,
      parent: null,
      x: 0,
      y: 0,
      title: 'New card',
      subtitle: '',
      mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
    });
  }

  const rootId = newNode.id;
  let worldW = 220;
  let worldH = 64;
  if (isCanvasContainer(newNode)) {
    const cfg = newNode.container || normalizeCanvasContainerConfig({});
    worldW = Math.max(180, Math.round(Number(cfg.minWidth) || 276));
    worldH = Math.max(104, Math.round(Number(cfg.minHeight) || 132));
  } else {
    const sz = typeof nodeSize === 'function' ? nodeSize(newNode) : { width: 220, height: 64 };
    worldW = Math.max(120, Math.round(sz.width || 220));
    worldH = Math.max(48, Math.round(sz.height || 64));
  }
  const originX = Math.round(world.x - worldW / 2);
  const originY = Math.round(world.y - worldH / 2);
  newNode.x = originX;
  newNode.y = originY;

  const preToolbarNodes = structuredClone(nodes);
  const origWithNew = [...structuredClone(preToolbarNodes), newNode, ...extraSubtreeNodes];
  const initPos = structuredClone(positions);
  const draftPos = { x: originX, y: originY, width: worldW, height: worldH, depth: 0 };
  initPos[rootId] = draftPos;

  const scale = Math.max(0.1, pan.scale || 1);
  const screenW = worldW * scale;
  const screenH = worldH * scale;
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

  if (ghostEl) {
    ghostEl.remove();
    ghostEl = null;
  }
  ghostEl = document.createElement('div');
  ghostEl.className = 'drag-ghost';
  ghostEl.style.width = `${screenW.toFixed(1)}px`;
  ghostEl.style.height = `${screenH.toFixed(1)}px`;

  const scaleWrap = document.createElement('div');
  scaleWrap.className = 'drag-ghost-scale';
  scaleWrap.style.transform = `scale(${scale})`;

  const tempWrap = document.createElement('div');
  tempWrap.innerHTML = typeof cardMarkup === 'function' ? cardMarkup(newNode, { x: 0, y: 0, width: worldW, height: worldH, depth: 0 }, new Set()) : '';
  const sourceEl = tempWrap.firstElementChild;
  scaleWrap.appendChild(cloneCardForGhost(sourceEl, newNode, worldW, 'ghost'));
  ghostEl.appendChild(scaleWrap);
  document.body.appendChild(ghostEl);

  $('#viewport')?.classList.add('is-freeform-dragging');
  document.body.classList.add('ls-cursor-grabbing');

  const allLiftedIds = [rootId, ...extraSubtreeNodes.map(n => n.id)];
  dragState = {
    id: rootId,
    cardEl: null,
    movable: true,
    pointerId: moveEvent.pointerId,
    startTime: now,
    startX: moveEvent.clientX,
    startY: moveEvent.clientY,
    startPanX: pan.x,
    startPanY: pan.y,
    lastX: moveEvent.clientX,
    lastY: moveEvent.clientY,
    lastClientX: moveEvent.clientX,
    lastClientY: moveEvent.clientY,
    lastMoveTime: now,
    speed: 0,
    sweep: null,
    selecting: false,
    fromToolbar: true,
    toolbarKind: kind,
    preToolbarNodes,
    freeformDrag: true,
    dragIds: [rootId],
    topDragIds: [rootId],
    liftedIds: allLiftedIds,
    liftedSet: new Set(allLiftedIds),
    startOriginMap: { [rootId]: { x: originX, y: originY } },
    moved: true,
    tilt: 0,
    grabOffsetX: screenW / 2,
    grabOffsetY: screenH / 2,
    grabFracX: 0.5,
    grabFracY: 0.5,
    cardWidth: screenW,
    cardHeight: screenH,
    ghostX: moveEvent.clientX - screenW / 2,
    ghostY: moveEvent.clientY - screenH / 2,
    _ghostSizeKey: `ff:${rootId}:${Math.round(worldW)}x${Math.round(worldH)}`,
    active: true,
    originalNodes: origWithNew,
    originalJSON: JSON.stringify(preToolbarNodes),
    previewBaseJSON: JSON.stringify(origWithNew),
    initialPositions: initPos,
    initialMeasuredHeights: { ...measuredHeights },
    previewKey: '',
    previewTarget: null,
    freeformPreviewKey: '__init__',
    freeformPreviewTarget: null
  };

  updateGhostTransform(moveEvent.clientX, moveEvent.clientY, dragState);
  positionFloatBar();
  return true;
}

function beginStashNativeCanvasDrag(st, moveEvent) {
  if (!isFreeformMode() || !st || !st.item || !moveEvent) return false;
  const stashed = st.item;
  if (!Array.isArray(stashed.nodes) || !stashed.nodes.length) return false;
  if (dragState) cleanupDrag(true);
  closeOverlays();
  if (editingNodeId) commitInlineEdit(true);
  if (editingNoteId) commitNoteEdit(true);
  window.getSelection?.()?.removeAllRanges?.();

  const idMap = new Map();
  for (const sn of stashed.nodes) {
    if (sn && sn.id) idMap.set(sn.id, uid());
  }
  const seqSwatches = stashed?.layoutMeta?.seqSwatches || null;
  const cloned = stashed.nodes.filter(Boolean).map(sn => {
    const copy = normalizeNode(structuredClone(sn));
    const oldId = sn.id;
    copy.id = idMap.get(oldId) || uid();
    if (sn.parent && idMap.has(sn.parent)) {
      copy.parent = idMap.get(sn.parent);
    } else {
      copy.parent = null;
    }
    if (seqSwatches && seqSwatches[oldId]) {
      if (!copy.style || typeof copy.style !== 'object') copy.style = {};
      for (const [k, v] of Object.entries(seqSwatches[oldId])) {
        if (copy.style[k] === undefined || copy.style[k] === '') copy.style[k] = v;
      }
    }
    if (copy.table && Array.isArray(copy.table.rows)) {
      copy.table = normalizeTableObject(copy.table);
    }
    return copy;
  });

  const rootId = idMap.get(stashed.rootNodeId) || cloned[0].id;
  const newRoot = cloned.find(n => n.id === rootId) || cloned[0];
  newRoot.parent = null;
  const extraSubtreeNodes = cloned.filter(n => n.id !== rootId);

  const savedPos = stashed.layoutPositions && stashed.layoutPositions[stashed.rootNodeId];
  const world = screenToWorld(moveEvent.clientX, moveEvent.clientY);
  let worldW = 220;
  let worldH = 72;
  if (savedPos && Number.isFinite(savedPos.width) && Number.isFinite(savedPos.height) && savedPos.width > 0 && savedPos.height > 0) {
    worldW = Math.max(80, Math.round(savedPos.width));
    worldH = Math.max(36, Math.round(savedPos.height));
  } else if (isCanvasContainer(newRoot)) {
    const cfg = newRoot.container || normalizeCanvasContainerConfig({});
    worldW = Math.max(180, Math.round(Number(cfg.minWidth) || 276));
    worldH = Math.max(104, Math.round(Number(cfg.minHeight) || 132));
  } else {
    const sz = typeof nodeSize === 'function' ? nodeSize(newRoot) : { width: 220, height: 72 };
    worldW = Math.max(120, Math.round(sz.width || 220));
    worldH = Math.max(40, Math.round(sz.height || 72));
  }

  const originX = Math.round(world.x - worldW / 2);
  const originY = Math.round(world.y - Math.min(80, worldH / 2));
  newRoot.x = originX;
  newRoot.y = originY;

  const preToolbarNodes = structuredClone(nodes);
  const origWithNew = [...structuredClone(preToolbarNodes), newRoot, ...extraSubtreeNodes];
  const initPos = structuredClone(positions);
  initPos[rootId] = { x: originX, y: originY, width: worldW, height: worldH, depth: 0 };

  const scale = Math.max(0.1, pan.scale || 1);
  if (ghostEl) {
    ghostEl.remove();
    ghostEl = null;
  }

  let ghostW = worldW;
  let ghostH = worldH;
  ghostEl = document.createElement('div');
  ghostEl.className = 'drag-ghost';
  const scaleWrap = document.createElement('div');
  scaleWrap.className = 'drag-ghost-scale';
  scaleWrap.style.transform = `scale(${scale})`;

  const built = typeof window._buildStashGhostCardNode === 'function'
    ? window._buildStashGhostCardNode(stashed, { forShelfReplica: false, idPrefix: 'sdg_' })
    : null;
  if (built && built.el) {
    ghostW = Math.max(80, Math.round(built.width || worldW));
    scaleWrap.appendChild(built.el);
  } else {
    const tempWrap = document.createElement('div');
    tempWrap.innerHTML = typeof cardMarkup === 'function' ? cardMarkup(newRoot, { x: 0, y: 0, width: worldW, height: worldH, depth: 0 }, new Set()) : '';
    const sourceEl = tempWrap.firstElementChild;
    scaleWrap.appendChild(cloneCardForGhost(sourceEl, newRoot, worldW, 'ghost'));
  }
  ghostEl.appendChild(scaleWrap);

  const stashScope = st.scope === 'library' ? 'library' : 'shelf';
  const subCount = extraSubtreeNodes.length;
  if (subCount > 0 && !isCanvasContainer(newRoot)) {
    const badge = document.createElement('span');
    badge.className = 'drag-ghost-count';
    badge.textContent = `+${subCount}`;
    ghostEl.appendChild(badge);
  }
  if (stashScope === 'library') {
    const copyBadge = document.createElement('span');
    copyBadge.className = 'drag-ghost-copy-badge';
    copyBadge.setAttribute('aria-hidden', 'true');
    copyBadge.textContent = '+';
    ghostEl.appendChild(copyBadge);
  }

  ghostEl.style.visibility = 'hidden';
  ghostEl.style.transform = 'translate3d(-9999px, -9999px, 0)';
  document.body.appendChild(ghostEl);
  if (built && built.el) {
    ghostH = Math.max(40, built.isComposite ? (built.height || built.el.offsetHeight || worldH) : (built.el.offsetHeight || built.height || worldH));
  }
  const screenW = ghostW * scale;
  const screenH = ghostH * scale;
  ghostEl.style.width = `${screenW.toFixed(1)}px`;
  ghostEl.style.height = `${screenH.toFixed(1)}px`;
  ghostEl.style.visibility = '';

  const grabOffsetX = screenW / 2;
  const grabOffsetY = Math.min(80 * scale, screenH / 2);
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const dragKind = typeof classifyStashItemKind === 'function' ? classifyStashItemKind(newRoot) : (stashed.kind || 'card');
  const dragMediaType = typeof classifyStashItemSubType === 'function'
    ? classifyStashItemSubType(newRoot)
    : (stashed.meta?.mediaType || stashed.meta?.subType || null);

  $('#viewport')?.classList.add('is-freeform-dragging');
  document.body.classList.add('ls-cursor-grabbing');
  if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(dragKind, dragMediaType);

  const allLiftedIds = [rootId, ...extraSubtreeNodes.map(n => n.id)];
  const isPageBlk = Boolean((typeof isPageTextBlock === 'function' && isPageTextBlock(newRoot)) || newRoot.isPageBlock);
  dragState = {
    id: rootId,
    cardEl: null,
    movable: true,
    pointerId: st.pointerId ?? moveEvent.pointerId,
    startTime: now,
    startX: moveEvent.clientX,
    startY: moveEvent.clientY,
    startPanX: pan.x,
    startPanY: pan.y,
    lastX: moveEvent.clientX,
    lastY: moveEvent.clientY,
    lastClientX: moveEvent.clientX,
    lastClientY: moveEvent.clientY,
    lastMoveTime: now,
    speed: 0,
    sweep: null,
    selecting: false,
    fromToolbar: false,
    fromStash: true,
    stashScope,
    stashSourceId: st.stashId,
    stashSourceEl: st.itemEl || null,
    stashSourceFolderId: stashed.folderId || null,
    stashItemTitle: stashed.title || 'Block',
    stashDragKind: dragKind,
    stashDragMediaType: dragMediaType,
    isPageBlockDrag: isPageBlk,
    preToolbarNodes,
    freeformDrag: true,
    dragIds: [rootId],
    topDragIds: [rootId],
    liftedIds: allLiftedIds,
    liftedSet: new Set(allLiftedIds),
    startOriginMap: { [rootId]: { x: originX, y: originY } },
    moved: true,
    tilt: 0,
    grabOffsetX,
    grabOffsetY,
    grabFracX: 0.5,
    grabFracY: screenH > 1 ? Math.max(0.12, Math.min(0.5, grabOffsetY / screenH)) : 0.5,
    cardWidth: screenW,
    cardHeight: screenH,
    ghostX: moveEvent.clientX - grabOffsetX,
    ghostY: moveEvent.clientY - grabOffsetY,
    _ghostSizeKey: `ff:${rootId}:${Math.round(ghostW)}x${Math.round(ghostH)}`,
    active: true,
    originalNodes: origWithNew,
    originalJSON: JSON.stringify(preToolbarNodes),
    previewBaseJSON: JSON.stringify(origWithNew),
    initialPositions: initPos,
    initialMeasuredHeights: { ...measuredHeights },
    previewKey: '',
    previewTarget: null,
    freeformPreviewKey: '__init__',
    freeformPreviewTarget: null
  };

  updateGhostTransform(moveEvent.clientX, moveEvent.clientY, dragState);
  positionFloatBar();
  return true;
}

function armWholeCard(e,card,id,opts={}) {
  const focusLockedRoot = typeof window.isStashFocusActive === 'function'
    && window.isStashFocusActive()
    && id === window.__stashFocusRootNodeId;
  clearHoverUnder(false);
  const cardRect = card.getBoundingClientRect();
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  dragState = {
    id,
    cardEl: card,
    focusStashDrag: Boolean(focusLockedRoot),
    movable: focusLockedRoot ? true : (opts.movable !== false),
    pointerId: e.pointerId,
    startTime: now,
    startX: e.clientX,
    startY: e.clientY,
    startPanX: pan.x,
    startPanY: pan.y,
    lastX: e.clientX,
    lastY: e.clientY,
    lastClientX: e.clientX,
    lastClientY: e.clientY,
    lastMoveTime: now,
    speed: 0,
    sweep: textSweepStart(e, opts.textHost || null, now),
    selecting: false,
    textHost: opts.textHost || null,
    clickTextHost: opts.clickTextHost || null,
    textboxBody: opts.textboxBody || null,
    label: opts.label || null,
    sectionQuickWriteId: opts.sectionQuickWriteId || null,
    isPageBlockDrag: Boolean(opts.isPageBlockDrag || (card && card.dataset.pageBlock === '1')),
    fromCardLayer: Boolean(opts.fromCardLayer),
    holdTimer: 0,
    hoverTargetId: null,
    hoverStartTime: 0,
    dwellTimer: 0,
    pendingChildTarget: null,
    lastWorldX: 0,
    lastWorldY: 0,
    tilt: 0,
    grabOffsetX: e.clientX - cardRect.left,
    grabOffsetY: e.clientY - cardRect.top,
    grabFracX: cardRect.width > 1 ? Math.max(0.08, Math.min(0.92, (e.clientX - cardRect.left) / cardRect.width)) : 0.5,
    grabFracY: cardRect.height > 1 ? Math.max(0.08, Math.min(0.92, (e.clientY - cardRect.top) / cardRect.height)) : 0.5,
    cardWidth: cardRect.width,
    cardHeight: cardRect.height,
    ghostX: cardRect.left,
    ghostY: cardRect.top,
    active: false,
    originalNodes: structuredClone(nodes),
    originalJSON: JSON.stringify(nodes),
    initialPositions: structuredClone(positions),
    initialMeasuredHeights: { ...measuredHeights },
    previewKey: '',
    previewTarget: null
  };
  pinCardPickup(dragState);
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
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode) {
    return;
  }

  // Exit entered table if clicking outside it
  if (typeof exitEnteredTableIfOutside === 'function') {
    exitEnteredTableIfOutside(e.target);
  }

  // 0. Never steal trim bar interactions
  if (e.target.closest('.ls-video-trimbar')) {
    return;
  }

  // 1a. Opposite-corner aspect-preserving video resize handles (Freeform / free containers)
  const videoCornerHandle = e.target.closest('[data-video-corner]');
  if (videoCornerHandle && typeof beginVideoCornerResize === 'function') {
    const card = videoCornerHandle.closest('.node');
    const id = card && card.dataset.id;
    if (card && id && beginVideoCornerResize(e, card, id, videoCornerHandle.dataset.videoCorner)) {
      return;
    }
  }

  // 1. Check card resize handles first
  const resizeHandle = e.target.closest('[data-resize]');
  if (resizeHandle) {
    const card = resizeHandle.closest('.node');
    const id = card && card.dataset.id;
    const target = node(id);
    const pos = id && positions[id];
    if (target && !isPageRoot(target) && pos) {
      e.preventDefault();
      e.stopPropagation();
      window.__lsVideoCommitForDrag?.(card);
      clearPickupDepth();
      clearHoverUnder();
      if (editingNodeId) commitInlineEdit(true);
      if (editingNoteId) commitNoteEdit(true);
      setSelection([id], id);
      card.classList.add('is-resizing');
      document.body.classList.add('ls-cursor-nwse-resize');
      const parentCtr = (isFreeformMode() && target.parent !== null) ? node(target.parent) : null;
      const parentPos = parentCtr && isCanvasContainer(parentCtr) ? positions[parentCtr.id] : null;
      const parentLayout = parentCtr && isCanvasContainer(parentCtr) ? ((parentCtr.container && parentCtr.container.layout) || 'column') : null;
      let parentSpan = null;
      if (parentCtr && parentPos && (parentLayout === 'grid' || parentLayout === 'column')) {
        const cfg = parentCtr.container || normalizeCanvasContainerConfig({});
        const pad = cfg.pad || 12;
        const gap = cfg.gap || 12;
        const cols = parentLayout === 'grid' ? Math.max(2, Math.min(6, Number(cfg.columns) || 2)) : 2;
        const meta = parentPos.gridMeta;
        const fullW = (meta && meta.fullW) || Math.max(210, parentPos.width - pad * 2);
        const colW = (meta && meta.colW) || Math.max(210, Math.floor((fullW - gap * (cols - 1)) / cols));
        parentSpan = {
          parentId: parentCtr.id,
          origParentLayout: parentLayout,
          origParentContainer: structuredClone(cfg),
          cols,
          pad,
          gap,
          colW,
          fullW,
          origGridCol: Number.isInteger(target.gridCol) ? target.gridCol : 0,
          currentMode: parentLayout === 'column' ? 'column-full' : (target.gridSpan === 'full' ? 'grid-full' : 'grid-col')
        };
      }
      resizeState = {
        id,
        dir: resizeHandle.dataset.resize,
        startX: e.clientX,
        startY: e.clientY,
        origW: pos.width,
        origH: pos.height,
        parentSpan,
        originalNodes: structuredClone(nodes),
        originalSettings: structuredClone(settings),
        changed: false
      };
      positionFloatBar();
      return;
    }
  }

  // 1b. Skip card drag when interacting with edge attachments, row dividers, media/container resizers, block controls, trimbar, canvas quick-add handles, or an entered table's inner controls/cells
  const isVsToggleDown = Boolean(e.target.closest('.cm-vs-toggle'));
  if (!isVsToggleDown && e.target.closest('.ls-video-trimbar, .node-quick-add, [data-drag-attachment], [data-row-divider], [data-cc-divider], [data-media-resize], [data-ctr-resize], [data-blk-act], [data-tbl-act], .ls-tbl-col-handle, .ls-tbl-row-handle, .ls-tbl-col-resizer, .ls-tbl-row-resizer, .card-video-form, .card-audio-seek, .card-audio-source-bar, .card-audio-cover, [data-audio-act], [data-audio-title], .is-audio-edit-layout [data-audio-comp], .cm-url-form, .cm-upload-pill, [data-cm-url-input], [data-cm-caption], [data-cm-caption-edit], .cm-stack-stage, .cm-gallery-hud, .cm-car-thumbs, .cm-tile-del, .cm-car-arrow, video, iframe, audio')) {
    return;
  }
  const enteredTableWrap = e.target.closest('.card-mini-table-wrap.is-table-entered');
  if (enteredTableWrap && !e.target.closest('[data-table-dragbar]')) {
    return;
  }

  const drilledLeaf = pickupDepth.current && pickupDepth.current !== e.target.closest('.node') ? pickupDepth.current : null;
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
    const innerBlk=textHost.closest('.card-inner-block');
    const movable=canMoveCardText(textHost);
    const isTitleOnly=titleMovesCard(owner,innerBlk);
    const intent=(isTitleOnly && drilledLeaf===innerBlk && !e.altKey)
      ? 'native'
      : cardTextIntent({
          onlyTitle:isTitleOnly,
          focused:document.activeElement===textHost,
          option:e.altKey,shift:e.shiftKey,touch:e.pointerType==='touch',movable
        });
    const isPageBlkOwner = owner && owner.dataset.pageBlock === '1';
    if (intent==='card' || (isPageBlkOwner && intent==='pickup')) {
      e.preventDefault();
      const targetNode = node(owner.dataset.id);
      if (targetNode && !isPageRoot(targetNode)) {
        armWholeCard(e,owner,owner.dataset.id,{textHost,movable:Boolean(isFreeformMode() || targetNode.parent!==null),isPageBlockDrag:isPageBlkOwner,fromCardLayer:true});
      }
      return;
    }
    if (intent==='pickup' && armInnerBlockDrag(e,owner,innerBlk,
        node(owner.dataset.id),{textHost})) {
      e.preventDefault();
      clearHoverUnder(false);
      return;
    }
    activateCardText(textHost);
    return;
  }

  // 2. Check picture pickup surface, inner-block reorder/split/container drop vs whole-card drag
  const rawCard = e.target.closest('.node');
  const rawCardNode = rawCard ? node(rawCard.dataset.id) : null;
  const card = (rawCard && (!rawCardNode || !isPageRoot(rawCardNode))) ? rawCard : null;
  const videoSurface = card ? e.target.closest('.ls-video-surface') : null;
  if (card && videoSurface && !spaceHeld && e.button === 0 && !e.target.closest('[data-cc-divider]')) {
    const id = card.dataset.id;
    const n = node(id);
    if (n && !isPageRoot(n) && (isFreeformMode() || n.parent !== null)) {
      e.preventDefault();
      armWholeCard(e, card, id, { videoSurfaceEl: card });
      return;
    }
  }
  if (card && !spaceHeld && e.button === 0 && (isVsToggleDown || !e.target.closest('button, input, textarea, [contenteditable="true"], [data-note-editor], [data-quick-note], .note-checkbox, .card-att, [data-progress-track], [data-progress-ring], [data-rating-node], [data-cw-toggle], [data-cw-field], [data-cw-meal-text], [data-cw-goal-title], [data-cw-goal-notes], [data-cw-day-margin], [data-cw-day-text], [data-cw-img-drop], [data-blk-act], [data-cc-divider], .card-media-placeholder, .cm-url-form, .cm-upload-pill, [data-cm-url-input], [data-cm-caption], [data-cm-caption-edit], .cm-stack-stage, .cm-gallery-hud, .cm-car-thumbs, .cm-tile-del, .cm-car-arrow, .tbl-item-chrome, [data-tbl-item-drag], [data-tbl-item-act], .tbl-cell-item, [data-audio-act], [data-audio-seek], video, iframe'))) {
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
    if (n && !isPageRoot(n) && (isFreeformMode() || n.parent !== null)) {
      if (isCanvasContainer(n) && !e.target.closest('button, a, input, textarea, [contenteditable="true"], .cc-row-divider, .page-choreo-divider, [data-ctr-resize], [data-row-divider], [data-cc-divider]')) {
        const openSlot = getPageOpenLineSlot(e.clientX, e.clientY);
        if (openSlot && openSlot.rootEl === card) {
          if (editingNodeId) commitInlineEdit(true);
          if (editingNoteId) commitNoteEdit(true);
          clearPickupDepth(true);
          clearHoverUnder();
          marqueeDrag = {
            startX: e.clientX,
            startY: e.clientY,
            active: false,
            shiftKey: e.shiftKey,
            baseIds: e.shiftKey ? new Set(activeSelectedIds()) : new Set(),
            pageOpenLineSlot: openSlot
          };
          return;
        }
      }
      armWholeCard(e,card,id);
      return;
    }
  }

  // 3. Space+drag or middle-mouse drag pans the canvas (disabled horizontally in Scrollable Page mode)
  if ((spaceHeld || e.button === 1) && !(typeof isPageMode === 'function' && isPageMode())) {
    vinylSpacePendingNodeId = null;
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    panDrag = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
    $('#viewport').classList.add('panning');
    return;
  }

  // 4. Empty canvas (or page sheet background) left-press starts marquee area selection (or opens clicked writable line slot on release)
  if (!card && e.button === 0) {
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    clearPickupDepth(true);
    clearHoverUnder();
    const openSlot = !e.target.closest('button, a, input, textarea, .cc-row-divider, .page-choreo-divider')
      ? getPageOpenLineSlot(e.clientX, e.clientY)
      : null;
    const fromFocusBackdrop = Boolean(
      typeof window.isStashFocusActive === 'function' &&
      window.isStashFocusActive() &&
      !e.target.closest('.node, button, a, input, textarea, [contenteditable="true"], .toolbar, #node-float-bar, #text-selection-toolbar, #stash-drawer, #stash-drawer-toggle, #stash-focus-bar, #elements-drawer, #image-crop-modal, #gallery-lightbox, .options-popover, #context-menu, #slash-menu, #db-visualiser, #db-group-peek, #db-safe-delete-popover, #databases-overlay, .dd-panel, .sel-under-tray, .font-window')
    );
    marqueeDrag = {
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      shiftKey: e.shiftKey,
      baseIds: e.shiftKey ? new Set(activeSelectedIds()) : new Set(),
      pageOpenLineSlot: openSlot,
      fromFocusBackdrop
    };
  }
});


window.addEventListener('pointermove', e => {
  if (resizeState) {
    const target = node(resizeState.id);
    if (!target) return;
    const isFocusRootResize = Boolean(
      typeof window.isStashFocusActive === 'function' &&
      window.isStashFocusActive() &&
      target.id === window.__stashFocusRootNodeId
    );
    const rawDx = (e.clientX - resizeState.startX) / pan.scale;
    const rawDy = (e.clientY - resizeState.startY) / pan.scale;
    const dx = isFocusRootResize ? rawDx * 2 : rawDx;
    const dy = isFocusRootResize ? rawDy * 2 : rawDy;
    target.style = target.style || {};
    const ps = resizeState.parentSpan;
    const isCtr = isCanvasContainer(target);
    const isMedia = isCanvasMedia(target);
    const isFramelessAudio = typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target);

    if (isFramelessAudio) {
      const hOverW = typeof VINYL_SLEEVE_RATIO === 'number' && VINYL_SLEEVE_RATIO > 0 ? VINYL_SLEEVE_RATIO : (204 / 290);
      const widthFromX = Math.round(resizeState.origW + dx);
      const widthFromY = Math.round(resizeState.origW + dy / hOverW);
      const rawW = Math.abs(dy / hOverW) > Math.abs(dx) ? widthFromY : widthFromX;
      let nextW = typeof clampFramelessAudioWidth === 'function'
        ? clampFramelessAudioWidth(rawW)
        : Math.max(150, Math.min(640, rawW));
      if (ps) {
        const parentCtr = node(ps.parentId);
        if (ps.origParentLayout === 'grid' && parentCtr) {
          const spanDelta = Math.max(40, ps.fullW - ps.colW);
          const promoteAt = ps.colW + Math.max(48, Math.round(spanDelta * 0.35));
          if (ps.currentMode === 'grid-col' && rawW >= promoteAt) {
            ps.currentMode = 'grid-full';
            target.gridSpan = 'full';
            delete target.gridCol;
            delete target.gridY;
          }
          const maxBoundW = ps.currentMode === 'grid-col' ? ps.colW : ps.fullW;
          nextW = Math.min(nextW, Math.max(150, Math.round(maxBoundW)));
        } else if (ps.origParentLayout === 'column' && parentCtr) {
          nextW = Math.min(nextW, Math.max(150, Math.round(ps.fullW)));
        }
      }
      target.style.customWidth = nextW;
      delete target.style.customHeight;
      resizeState.changed = true;
      layout();
      syncLiveResizeDOM(resizeState.id);
      if (isFocusRootResize && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ lockScale: true });
      }
      return;
    }

    if (ps) {
      const parentCtr = node(ps.parentId);
      const rawW = Math.round(resizeState.origW + dx);
      const reqH = (isCtr || isMedia)
        ? Math.min(1400, Math.max(110, Math.round(resizeState.origH + dy)))
        : Math.min(520, Math.max(44, Math.round(resizeState.origH + dy)));
      const spanDelta = Math.max(40, ps.fullW - ps.colW);

      const minW = isCtr ? 220 : (isMedia ? 140 : 120);
      const isInPageRoot = Boolean(parentCtr && isPageRoot(parentCtr));
      const maxAllowedW = isInPageRoot ? ps.fullW : Math.min(1600, Math.max(ps.fullW, rawW));

      if (ps.origParentLayout === 'grid' && parentCtr) {
        const promoteAt = ps.colW + Math.max(56, Math.round(spanDelta * 0.42));

        if (ps.currentMode === 'grid-col' && rawW >= promoteAt) {
          // Promote decisively once past the column band; never strobe back while resizing
          ps.currentMode = 'grid-full';
          target.gridSpan = 'full';
          delete target.gridCol;
          delete target.gridY;
        }

        let snappedW;
        if (ps.currentMode === 'grid-full') {
          const clampedW = Math.max(minW, Math.min(isInPageRoot ? ps.fullW : 1600, rawW));
          const nearFull = Math.abs(clampedW - ps.fullW) <= 14;
          snappedW = nearFull ? ps.fullW : clampedW;
          if (nearFull) {
            delete target.style.customWidth;
          } else {
            target.style.customWidth = snappedW;
          }
        } else {
          const clampedColW = Math.max(minW, Math.min(ps.colW, rawW));
          const nearCol = Math.abs(clampedColW - ps.colW) <= 12;
          snappedW = nearCol ? ps.colW : clampedColW;
          if (nearCol) {
            delete target.style.customWidth;
          } else {
            target.style.customWidth = snappedW;
          }
        }

        if (isCtr) {
          target.style.customHeight = reqH;
          const nextMinW = (ps.currentMode === 'grid-full' && !target.style.customWidth) ? undefined : snappedW;
          const nextCfg = { ...(target.container || {}), minHeight: reqH };
          if (nextMinW !== undefined) nextCfg.minWidth = nextMinW;
          else delete nextCfg.minWidth;
          target.container = normalizeCanvasContainerConfig(nextCfg);
        } else if (isMedia && target.media?.mediaType === 'video') {
          delete target.style.customHeight;
        } else {
          target.style.customHeight = reqH;
        }
      } else if (ps.origParentLayout === 'column' && parentCtr) {
        const clampedW = Math.max(minW, Math.min(maxAllowedW, rawW));
        const nearFull = Math.abs(clampedW - ps.fullW) <= 14;
        const snappedW = nearFull ? ps.fullW : clampedW;
        if (nearFull) {
          delete target.style.customWidth;
        } else {
          target.style.customWidth = snappedW;
        }
        if (isCtr) {
          target.style.customHeight = reqH;
          const nextCfg = { ...(target.container || {}), minHeight: reqH };
          if (nearFull) delete nextCfg.minWidth;
          else nextCfg.minWidth = snappedW;
          target.container = normalizeCanvasContainerConfig(nextCfg);
        } else if (isMedia && target.media?.mediaType === 'video') {
          delete target.style.customHeight;
        } else {
          target.style.customHeight = reqH;
        }
      }

      resizeState.changed = true;
      layout();
      if (!isCtr && !isMedia) {
        const el = $(`#nodes .node[data-id="${resizeState.id}"]`);
        const snappedPos = positions[resizeState.id];
        delete measuredHeights[resizeState.id];
        if (el && snappedPos) {
          el.style.width = `${snappedPos.width}px`;
          el.style.minHeight = `${reqH}px`;
          const actualH = Math.ceil(el.offsetHeight || reqH);
          measuredHeights[resizeState.id] = actualH;
          target.style.customHeight = Math.max(reqH, actualH);
          layout();
        }
      }
      syncLiveResizeDOM(resizeState.id);
      return;
    }

    if (isCtr) {
      const nextW = Math.min(1600, Math.max(220, Math.round(resizeState.origW + dx)));
      const reqH = Math.min(1400, Math.max(110, Math.round(resizeState.origH + dy)));
      target.style.customWidth = nextW;
      target.style.customHeight = reqH;
      target.container = normalizeCanvasContainerConfig({ ...(target.container || {}), minWidth: nextW, minHeight: reqH });
      resizeState.changed = true;
      layout();
      syncLiveResizeDOM(resizeState.id);
      if (isFocusRootResize && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ lockScale: true });
      }
      return;
    }
    if (isMedia) {
      const nextW = Math.min(1400, Math.max(140, Math.round(resizeState.origW + dx)));
      let reqH = Math.min(1400, Math.max(110, Math.round(resizeState.origH + dy)));
      if (e.shiftKey && resizeState.origW > 0 && resizeState.origH > 0) {
        reqH = Math.min(1400, Math.max(110, Math.round(nextW * (resizeState.origH / resizeState.origW))));
      }
      target.style.customWidth = nextW;
      target.style.customHeight = reqH;
      resizeState.changed = true;
      layout();
      syncLiveResizeDOM(resizeState.id);
      if (isFocusRootResize && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ lockScale: true });
      }
      return;
    }
    const maxCardW = isFreeformMode() ? 1200 : 560;
    const nextW = Math.min(maxCardW, Math.max(120, Math.round(resizeState.origW + dx)));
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
    if (isFocusRootResize && typeof window.centerStashFocusView === 'function') {
      window.centerStashFocusView({ lockScale: true });
    }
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
        const mn = node(id);
        if (mn && isPageRoot(mn)) continue;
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
    if (dragState.pointerId != null && e.pointerId !== dragState.pointerId) return;
    if (dragState.selecting) {
      extendSweep(dragState, e.clientX, e.clientY);
      return;
    }
    if (!dragState.active) {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const decision = sweepDecision(dragState, e.clientX, e.clientY, now);
      if (decision === 'wait') return;
      if (decision === 'checkText' && beginSweep(dragState, e.clientX, e.clientY)) return;
      dragState.sweep = null;
      if (!dragState.movable) return;
      dragState.active = true;
      window.__lsVideoCommitForDrag?.(dragState.cardEl);
      if (dragState.videoSurfaceEl) document.body.classList.add('ls-video-gesturing');
      releaseCardPickup(dragState, true);
      releaseCardEditor();
      clearHoverUnder();

      if (dragState.focusStashDrag) {
        const focusMeta = typeof window.getStashFocusMeta === 'function' ? window.getStashFocusMeta() : null;
        const origNode = node(dragState.id);
        const dragKind = focusMeta?.kind || (typeof classifyStashItemKind === 'function' && origNode ? classifyStashItemKind(origNode) : 'card');
        const dragMediaType = focusMeta?.mediaType || (dragKind === 'media' && typeof normalizeStashMediaType === 'function'
          ? normalizeStashMediaType(origNode?.media?.mediaType || origNode?.media?.type)
          : null);
        dragState.stashDragKind = dragKind;
        dragState.stashDragMediaType = dragMediaType;
        dragState.freeformDrag = false;
        dragState.overStash = false;
        dragState.focusDropFolderId = null;
        dragState.ghostX = dragState.cardEl ? dragState.cardEl.getBoundingClientRect().left : (e.clientX - 100);
        dragState.ghostY = dragState.cardEl ? dragState.cardEl.getBoundingClientRect().top : (e.clientY - 60);
        ghostEl = typeof window.createFocusReturnGhost === 'function'
          ? window.createFocusReturnGhost(dragState.id)
          : null;
        if (ghostEl) {
          ghostEl.style.transition = 'box-shadow 180ms ease, opacity 180ms ease';
          document.body.appendChild(ghostEl);
        }
        $$('#nodes .node[data-focus-root="1"]').forEach(el => el.classList.add('is-focus-dragging-out'));
        document.body.classList.add('ls-cursor-grabbing');
        if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(dragKind, dragMediaType);
      } else if (isFreeformMode()) {
        const curSel = activeSelectedIds();
        const rawSel = curSel.includes(dragState.id) ? curSel : [dragState.id];
        if (!curSel.includes(dragState.id)) {
          setSelection([dragState.id], dragState.id);
          updateSelectionClasses();
        }
        const rawSelSet = new Set(rawSel);
        // Only treat top-level items in the selection as primary movers (children of a selected container move with it)
        const topDragIds = rawSel.filter(id => !ancestors(id).some(a => rawSelSet.has(a.id)));
        const liftedIdsSet = new Set();
        topDragIds.forEach(tid => {
          liftedIdsSet.add(tid);
          descendants(tid).forEach(d => {
            if (positions[d.id]) liftedIdsSet.add(d.id);
          });
        });
        const liftedIds = [...liftedIdsSet].sort((a, b) => {
          const na = node(a), nb = node(b);
          const ac = isCanvasContainer(na) ? 0 : 1;
          const bc = isCanvasContainer(nb) ? 0 : 1;
          if (ac !== bc) return ac - bc;
          return ((positions[a]?.depth || 0) - (positions[b]?.depth || 0));
        });

        dragState.freeformDrag = true;
        dragState.dragIds = liftedIds;
        dragState.topDragIds = topDragIds;
        dragState.liftedIds = liftedIds;
        dragState.liftedSet = liftedIdsSet;
        dragState.startOriginMap = {};
        dragState.startPanX = pan.x;
        dragState.startPanY = pan.y;
        dragState.initialMeasuredHeights = { ...measuredHeights };
        dragState.moved = false;
        dragState.lastClientX = e.clientX;
        dragState.lastClientY = e.clientY;
        dragState.freeformPreviewKey = '__init__';
        dragState.freeformPreviewTarget = null;

        const domMap = {};
        let minWorldX = Infinity, minWorldY = Infinity;
        let minScreenLeft = Infinity, minScreenTop = Infinity;
        let maxScreenRight = -Infinity, maxScreenBottom = -Infinity;

        liftedIds.forEach(did => {
          const dn = node(did);
          const dp = positions[did];
          const wx = dp ? dp.x : (Number.isFinite(Number(dn?.x)) ? Number(dn.x) : 0);
          const wy = dp ? dp.y : (Number.isFinite(Number(dn?.y)) ? Number(dn.y) : 0);
          dragState.startOriginMap[did] = { x: wx, y: wy };
          if (wx < minWorldX) minWorldX = wx;
          if (wy < minWorldY) minWorldY = wy;
          const safeDid = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(did) : did;
          const domEl = $(`#nodes .node[data-id="${safeDid}"]`);
          if (domEl) {
            domMap[did] = domEl;
            const r = domEl.getBoundingClientRect();
            if (r.left < minScreenLeft) minScreenLeft = r.left;
            if (r.top < minScreenTop) minScreenTop = r.top;
            if (r.right > maxScreenRight) maxScreenRight = r.right;
            if (r.bottom > maxScreenBottom) maxScreenBottom = r.bottom;
          }
        });

        ghostEl = document.createElement('div');
        ghostEl.className = 'drag-ghost';

        const scaleWrap = document.createElement('div');
        scaleWrap.className = 'drag-ghost-scale';
        scaleWrap.style.transform = `scale(${pan.scale})`;

        if (liftedIds.length === 1) {
          const onlyId = liftedIds[0];
          const onlyPos = positions[onlyId];
          ghostEl.style.width = `${dragState.cardWidth.toFixed(1)}px`;
          ghostEl.style.height = `${dragState.cardHeight.toFixed(1)}px`;
          if (onlyPos) {
            dragState._ghostSizeKey = `ff:${onlyId}:${Math.round(onlyPos.width)}x${Math.round(onlyPos.height)}`;
          }
          scaleWrap.appendChild(
            cloneCardForGhost(
              domMap[onlyId],
              node(onlyId, dragState.originalNodes),
              Math.round(dragState.cardWidth / Math.max(0.1, pan.scale)),
              'ghost'
            )
          );
        } else {
          const groupW = Number.isFinite(maxScreenRight - minScreenLeft) ? Math.max(1, maxScreenRight - minScreenLeft) : dragState.cardWidth;
          const groupH = Number.isFinite(maxScreenBottom - minScreenTop) ? Math.max(1, maxScreenBottom - minScreenTop) : dragState.cardHeight;
          ghostEl.style.width = `${groupW.toFixed(1)}px`;
          ghostEl.style.height = `${groupH.toFixed(1)}px`;
          if (Number.isFinite(minScreenLeft) && Number.isFinite(minScreenTop)) {
            dragState.grabOffsetX = dragState.startX - minScreenLeft;
            dragState.grabOffsetY = dragState.startY - minScreenTop;
          }
          liftedIds.forEach((did, idx) => {
            const origPos = dragState.startOriginMap[did] || { x: minWorldX, y: minWorldY };
            const dp = positions[did];
            const itemNode = node(did, dragState.originalNodes);
            const itemWrap = document.createElement('div');
            itemWrap.className = 'drag-ghost-item';
            itemWrap.style.left = `${(origPos.x - minWorldX).toFixed(1)}px`;
            itemWrap.style.top = `${(origPos.y - minWorldY).toFixed(1)}px`;
            itemWrap.style.zIndex = isCanvasContainer(itemNode) ? String(1 + (dp?.depth || 0)) : String(4 + (dp?.depth || 0));
            itemWrap.appendChild(
              cloneCardForGhost(
                domMap[did],
                itemNode,
                dp ? Math.round(dp.width) : 240,
                `ghost_${idx}`
              )
            );
            scaleWrap.appendChild(itemWrap);
          });
        }

        ghostEl.appendChild(scaleWrap);
        if (liftedIds.length > 1) {
          const countBadge = document.createElement('span');
          countBadge.className = 'drag-ghost-count';
          countBadge.textContent = `+${liftedIds.length - 1}`;
          ghostEl.appendChild(countBadge);
        }

        liftedIds.forEach(did => {
          if (domMap[did]) domMap[did].classList.add('is-freeform-lifted');
        });

        document.body.appendChild(ghostEl);
        $('#viewport')?.classList.add('is-freeform-dragging');
        dragState.lastX = e.clientX;
        dragState.lastY = e.clientY;
        dragState.lastMoveTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        updateGhostTransform(e.clientX, e.clientY, dragState);
        positionFloatBar();
        if (!dragState.fromToolbar) {
          const firstDragNode = node((dragState.topDragIds || dragState.dragIds || [])[0], dragState.originalNodes);
          const dragKind = firstDragNode && typeof classifyStashItemKind === 'function' ? classifyStashItemKind(firstDragNode) : 'card';
          const dragMediaType = firstDragNode && typeof classifyStashItemSubType === 'function'
            ? classifyStashItemSubType(firstDragNode)
            : ((dragKind === 'media' && typeof normalizeStashMediaType === 'function')
              ? normalizeStashMediaType(firstDragNode?.media?.mediaType || firstDragNode?.media?.type)
              : null);
          dragState.stashDragKind = dragKind;
          dragState.stashDragMediaType = dragMediaType;
          if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(dragKind, dragMediaType);
          if (stashDrawerOpen && typeof window.autoOpenStashCategoryForKind === 'function') {
            window.autoOpenStashCategoryForKind(dragKind, dragMediaType);
          }
        }
      } else {
        setSelection([dragState.id], dragState.id);
        const origNode = node(dragState.id, dragState.originalNodes);
        const origPos = positions[dragState.id];
        const subCount = descendants(dragState.id, dragState.originalNodes).length;
        const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(dragState.id) : dragState.id;
        const sourceCard = $(`#nodes .node[data-id="${safeId}"]`);
        dragState.initialMeasuredHeights = { ...measuredHeights };
        if (origPos && origNode) {
          dragState._ghostSizeKey = `mm:${origNode.id}:${Math.round(origPos.width)}x${Math.round(origPos.height)}:${origPos.depth || 0}:${origPos.side || ''}:${origNode.parent || ''}`;
        }

        ghostEl = document.createElement('div');
        ghostEl.className = 'drag-ghost';
        ghostEl.style.width = `${dragState.cardWidth.toFixed(1)}px`;
        ghostEl.style.height = `${dragState.cardHeight.toFixed(1)}px`;

        const scaleWrap = document.createElement('div');
        scaleWrap.className = 'drag-ghost-scale';
        scaleWrap.style.transform = `scale(${pan.scale})`;
        scaleWrap.appendChild(
          cloneCardForGhost(
            sourceCard,
            origNode,
            Math.round(dragState.cardWidth / Math.max(0.1, pan.scale)),
            'ghost'
          )
        );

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
        dragState.lastClientX = e.clientX;
        dragState.lastClientY = e.clientY;
        dragState.lastMoveTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        updateGhostTransform(e.clientX, e.clientY, dragState);
        applyPreviewTransforms(dragState);
        if (origNode && origNode.parent !== null) {
          const dragKind = typeof classifyStashItemKind === 'function' ? classifyStashItemKind(origNode) : 'card';
          const dragMediaType = typeof classifyStashItemSubType === 'function'
            ? classifyStashItemSubType(origNode)
            : ((dragKind === 'media' && typeof normalizeStashMediaType === 'function')
              ? normalizeStashMediaType(origNode?.media?.mediaType || origNode?.media?.type)
              : null);
          dragState.stashDragKind = dragKind;
          dragState.stashDragMediaType = dragMediaType;
          if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(dragKind, dragMediaType);
          if (stashDrawerOpen && typeof window.autoOpenStashCategoryForKind === 'function') {
            window.autoOpenStashCategoryForKind(dragKind, dragMediaType);
          }
        }
      }
    }
    if (dragState.active && dragState.focusStashDrag) {
      dragState.lastClientX = e.clientX;
      dragState.lastClientY = e.clientY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      const hitStash = typeof hitStashDrawerAtClient === 'function' ? hitStashDrawerAtClient(e.clientX, e.clientY) : false;
      dragState.overStash = Boolean(hitStash);
      if (ghostEl) {
        const gw = parseFloat(ghostEl.style.width) || ghostEl.offsetWidth || 200;
        const gh = parseFloat(ghostEl.style.height) || ghostEl.offsetHeight || 120;
        const gx = e.clientX - (Number.isFinite(dragState.grabOffsetX) ? dragState.grabOffsetX : gw / 2);
        const gy = e.clientY - (Number.isFinite(dragState.grabOffsetY) ? dragState.grabOffsetY : gh / 2);
        const tilt = Math.max(-4, Math.min(4, (e.clientX - dragState.startX) * 0.015));
        ghostEl.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) scale(0.96) rotate(${tilt.toFixed(2)}deg)`;
      }
      const stashDrawerEl = document.getElementById('stash-drawer');
      if (stashDrawerEl && stashDrawerEl.classList.contains('open')) {
        const dRect = stashDrawerEl.getBoundingClientRect();
        stashDrawerEl.classList.toggle('is-edge-crossing', Math.abs(e.clientX - dRect.left) <= 42);
      } else if (stashDrawerEl) {
        stashDrawerEl.classList.remove('is-edge-crossing');
      }
      const dragKind = dragState.stashDragKind || 'card';
      const dragMediaType = dragState.stashDragMediaType || null;
      if (hitStash) {
        ghostEl?.classList.add('is-over-stash-threshold');
        const dropFolderId = typeof hitStashFolderAtClient === 'function'
          ? hitStashFolderAtClient(e.clientX, e.clientY, dragKind, dragMediaType)
          : null;
        dragState.focusDropFolderId = dropFolderId;
        const ghostH = ghostEl ? (parseFloat(ghostEl.style.height) || ghostEl.offsetHeight || 100) : 100;
        if (typeof setStashDropArmed === 'function') {
          setStashDropArmed(true, { autoOpen: false, folderId: dropFolderId, itemKind: dragKind, mediaType: dragMediaType, ghostHeight: ghostH });
        }
        if (typeof scheduleStashEdgeAutoOpen === 'function') {
          scheduleStashEdgeAutoOpen(e.clientX, e.clientY, { itemKind: dragKind, mediaType: dragMediaType });
        }
      } else {
        ghostEl?.classList.remove('is-over-stash-threshold');
        dragState.focusDropFolderId = null;
        if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
        if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      }
      return;
    }
    if (dragState.active && dragState.freeformDrag) {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      dragState.lastY = e.clientY;
      dragState.lastMoveTime = now;
      dragState.lastClientX = e.clientX;
      dragState.lastClientY = e.clientY;
      dragState.moved = true;
      if (typeof isPageMode === 'function' && isPageMode() && typeof getPageScrollBounds === 'function') {
        const b = getPageScrollBounds();
        if (b && b.scrollableDist > 0) {
          let edgeDy = 0;
          if (e.clientY < 92) edgeDy = Math.round(((92 - e.clientY) / 92) * 16);
          else if (e.clientY > b.vh - 68) edgeDy = -Math.round(((e.clientY - (b.vh - 68)) / 68) * 16);
          if (edgeDy !== 0) {
            const nextY = Math.max(b.minPanY, Math.min(b.maxPanY, pan.y + edgeDy));
            if (nextY !== pan.y) {
              pan.y = nextY;
              syncPageScrollTarget(pan.y);
              updateStageTransform();
            }
          }
        }
      }
      const inStashFocus = typeof window.isStashFocusActive === 'function' && window.isStashFocusActive();
      const hitStash = (!inStashFocus && !dragState.fromToolbar && typeof hitStashDrawerAtClient === 'function')
        ? hitStashDrawerAtClient(e.clientX, e.clientY)
        : false;
      dragState.overStash = Boolean(hitStash);
      updateGhostTransform(e.clientX, e.clientY, dragState);
      const stashDrawerEl = document.getElementById('stash-drawer');
      if (stashDrawerEl && stashDrawerEl.classList.contains('open')) {
        const dRect = stashDrawerEl.getBoundingClientRect();
        const nearShelfEdge = Math.abs(e.clientX - dRect.left) <= 42;
        stashDrawerEl.classList.toggle('is-edge-crossing', nearShelfEdge);
      } else if (stashDrawerEl) {
        stashDrawerEl.classList.remove('is-edge-crossing');
      }

      const world = screenToWorld(e.clientX, e.clientY);
      const singleDragId = (dragState.topDragIds && dragState.topDragIds.length === 1) ? dragState.topDragIds[0] : null;
      const singleDragOrig = singleDragId ? node(singleDragId, dragState.originalNodes) : null;
      dragState.lastAltKey = Boolean(e.altKey);
      if (hitStash) {
        if (ghostEl) {
          ghostEl.classList.add('is-over-stash-threshold');
          ghostEl.classList.remove('is-media-insert-ghost');
        }
        snapFreeformNodesImmediate(dragState);
        clearFreeformColHint(dragState);
        syncFreeformDropSlot(dragState, null, false);
        const primaryDragId = (dragState.topDragIds && dragState.topDragIds[0]) || dragState.id;
        if (primaryDragId && (!dragState.liftedIds || dragState.liftedIds.length <= 1)) {
          const origNode = node(primaryDragId, dragState.originalNodes);
          const origPos = dragState.initialPositions && dragState.initialPositions[primaryDragId];
          if (origNode && origPos) syncGhostToTargetSize(dragState, origNode, origPos);
        }
        clearMediaNodeDropPreview(dragState);
        clearTableCellDropTargets();
        const dragKind = dragState.stashDragKind || 'card';
        const dragMediaType = dragState.stashDragMediaType || null;
        if (typeof window.updateDrawerTabDragDwell === 'function') {
          window.updateDrawerTabDragDwell(e.clientX, e.clientY, { itemKind: dragKind, mediaType: dragMediaType });
        }
        const dropFolderId = typeof hitStashFolderAtClient === 'function' ? hitStashFolderAtClient(e.clientX, e.clientY, dragKind, dragMediaType) : null;
        const ghostH = ghostEl ? (parseFloat(ghostEl.style.height) || ghostEl.offsetHeight || 100) : 100;
        if (typeof setStashDropArmed === 'function') {
          setStashDropArmed(true, { autoOpen: false, folderId: dropFolderId, itemKind: dragKind, mediaType: dragMediaType, ghostHeight: ghostH });
        }
        if (typeof scheduleStashEdgeAutoOpen === 'function') {
          scheduleStashEdgeAutoOpen(e.clientX, e.clientY, { itemKind: dragKind, mediaType: dragMediaType });
        }
        dragState.freeformPreviewKey = dropFolderId ? `stash-drawer:${dropFolderId}` : 'stash-drawer';
        dragState.freeformPreviewTarget = { kind: 'stash-drawer', folderId: dropFolderId };
        return;
      }
      if (ghostEl) ghostEl.classList.remove('is-over-stash-threshold');
      if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      const canDropMediaIntoCard = Boolean(singleDragOrig && isCanvasMedia(singleDragOrig));
      const canDropPageBlockIntoCard = Boolean(
        singleDragOrig &&
        typeof isPageTextBlock === 'function' &&
        isPageTextBlock(singleDragOrig) &&
        typeof absorbPageBlockIntoCard === 'function' &&
        typeof pageTextNodeToCardBlockSpec === 'function'
      );
      const hoverTableCell = canDropMediaIntoCard
        ? hitTableCellAtClient(e.clientX, e.clientY, dragState.liftedSet)
        : null;
      if (hoverTableCell) {
        const hadLayoutSplit = Boolean(
          dragState.freeformPreviewTarget?.gridTarget?.makePartnerCol ||
          dragState.freeformPreviewTarget?.gridTarget?.promoteColumnToGrid ||
          dragState.freeformPreviewTarget?.gridTarget?.insertNewCol
        );
        if (hadLayoutSplit && JSON.stringify(nodes) !== (dragState.previewBaseJSON || dragState.originalJSON)) {
          nodes = structuredClone((dragState.fromToolbar || dragState.fromStash) ? dragState.preToolbarNodes : dragState.originalNodes);
          layout();
        }
        snapFreeformNodesImmediate(dragState);
        clearFreeformColHint(dragState);
        syncFreeformDropSlot(dragState, null, false);
        clearMediaNodeDropPreview(dragState);
        if (ghostEl) ghostEl.classList.add('is-media-insert-ghost');
        hoverTableCell.classList.add('is-cell-drop-target');
        const targetNodeId = hoverTableCell.dataset.tableCell;
        const tableKey = hoverTableCell.dataset.tableKey || 'table';
        const row = Number(hoverTableCell.dataset.row);
        const col = Number(hoverTableCell.dataset.col);
        dragState.freeformPreviewKey = `table-cell:${targetNodeId}:${tableKey}:${row}:${col}`;
        dragState.freeformPreviewTarget = { kind: 'table-cell', targetNodeId, tableKey, row, col };
        return;
      }
      clearTableCellDropTargets();
      const rawHoverCard = (canDropMediaIntoCard || canDropPageBlockIntoCard)
        ? hitStrictCardMediaTarget(e.clientX, e.clientY, dragState.liftedSet)
        : null;
      const hoverMediaCard = (rawHoverCard && !shouldPreferContainerSideOverCardDrop(rawHoverCard, e.clientX, e.clientY, world, dragState))
        ? rawHoverCard
        : null;

      if (hoverMediaCard) {
        const hadLayoutSplit = Boolean(
          dragState.freeformPreviewTarget?.gridTarget?.makePartnerCol ||
          dragState.freeformPreviewTarget?.gridTarget?.promoteColumnToGrid ||
          dragState.freeformPreviewTarget?.gridTarget?.insertNewCol
        );
        if (hadLayoutSplit && JSON.stringify(nodes) !== (dragState.previewBaseJSON || dragState.originalJSON)) {
          nodes = structuredClone((dragState.fromToolbar || dragState.fromStash) ? dragState.preToolbarNodes : dragState.originalNodes);
          layout();
        }
        snapFreeformNodesImmediate(dragState);
        clearFreeformColHint(dragState);
        syncFreeformDropSlot(dragState, null, false);
        if (ghostEl) ghostEl.classList.add('is-media-insert-ghost');

        const cardId = hoverMediaCard.dataset.id;
        const cardWidth = positions[cardId]?.width || dragState.initialPositions?.[cardId]?.width || 260;
        const isPageBlkDrop = Boolean(!canDropMediaIntoCard && canDropPageBlockIntoCard);
        const nextSpec = isPageBlkDrop
          ? pageTextNodeToCardBlockSpec(singleDragOrig)
          : mediaNodeToCardBlockSpec(singleDragOrig, cardWidth);
        const targetKind = isPageBlkDrop ? 'card-page-block' : 'card-media';
        const st = dragState.mediaDropPreview ||= {
          active: true,
          isMediaNodeDrop: true,
          isPageBlockDrop: isPageBlkDrop,
          depth: {},
          hoverCardEl: null,
          dropIndex: -1,
          spec: nextSpec
        };
        st.active = true;
        st.isPageBlockDrop = isPageBlkDrop;
        st.spec = nextSpec;
        if (st.hoverCardEl !== hoverMediaCard) {
          if (typeof clearProjection === 'function') clearProjection(st);
          if (st.hoverCardEl) st.hoverCardEl.classList.remove('is-media-drop-target');
          st.hoverCardEl = hoverMediaCard;
          hoverMediaCard.classList.add('is-media-drop-target');
        }
        const computeCardDropIndex = () => {
          const nested = typeof nestedPlacement === 'function'
            ? nestedPlacement(st, hoverMediaCard, e.clientX, e.clientY, () => {
                if (dragState && dragState.active && dragState.freeformDrag && st.hoverCardEl === hoverMediaCard) {
                  const nextIdx = computeCardDropIndex();
                  st.dropIndex = nextIdx;
                  dragState.freeformPreviewKey = `${targetKind}:${cardId}:${JSON.stringify(nextIdx)}`;
                  dragState.freeformPreviewTarget = { kind: targetKind, targetCardId: cardId, dropIndex: nextIdx };
                  if (typeof scheduleProjection === 'function') {
                    scheduleProjection(st, hoverMediaCard, [targetKind, st.spec.blockKind, nextIdx], e.clientX, e.clientY);
                  }
                }
              })
            : null;
          if (nested) return { anchorKey: nested.key, mode: nested.mode };
          return typeof libraryDropAnchor === 'function'
            ? libraryDropAnchor(hoverMediaCard, e.clientY, st.spec, st, e.clientX)
            : -1;
        };
        st.dropIndex = computeCardDropIndex();
        dragState.freeformPreviewKey = `${targetKind}:${cardId}:${JSON.stringify(st.dropIndex)}`;
        dragState.freeformPreviewTarget = { kind: targetKind, targetCardId: cardId, dropIndex: st.dropIndex };
        if (typeof scheduleProjection === 'function') {
          scheduleProjection(st, hoverMediaCard, [targetKind, st.spec.blockKind, st.dropIndex], e.clientX, e.clientY);
        }
        return;
      }

      clearMediaNodeDropPreview(dragState);
      const hitCtr = findFreeformContainerAt(world.x, world.y, dragState.liftedSet, dragState.initialPositions);
      if (hitCtr) {
        const origHitCtr = node(hitCtr.id, dragState.originalNodes) || hitCtr;
        const cfg = origHitCtr.container || normalizeCanvasContainerConfig({});
        if (cfg.layout === 'free') {
          clearFreeformColHint(dragState);
          const key = `free:${hitCtr.id}`;
          if (key !== dragState.freeformPreviewKey) {
            dragState.freeformPreviewKey = key;
            dragState.freeformPreviewTarget = { kind: 'free', containerId: hitCtr.id };
            const candidate = applyFreeformContainerDrop(structuredClone(dragState.originalNodes), dragState.topDragIds, null);
            if (candidate) {
              measuredHeights = { ...(dragState.initialMeasuredHeights || {}) };
              nodes = candidate;
              layout();
              syncPreviewMeasuredHeights(dragState);
              applyFreeformContainerPreview(dragState, hitCtr.id, false);
            } else {
              syncFreeformDropSlot(dragState, hitCtr.id, false);
            }
          }
        } else if (cfg.layout === 'grid') {
          const gridTarget = computeGridDropTarget(origHitCtr, world.x, world.y, dragState);
          const key = `grid:${hitCtr.id}:${gridTarget.gridSpan || 1}:${gridTarget.gridCol}:${gridTarget.insertSibIdx}:${gridTarget.gridY ?? 't'}:${gridTarget.insertNewCol ? 1 : 0}:${gridTarget.makePartnerCol ? (gridTarget.makePartnerCol.id + '_' + gridTarget.makePartnerCol.col) : ''}`;
          const applyGridPreview = () => {
            const candidate = applyFreeformContainerDrop(
              structuredClone(dragState.originalNodes),
              dragState.topDragIds,
              hitCtr.id,
              -1,
              null,
              gridTarget
            );
            if (candidate) {
              dragState.freeformPreviewKey = key;
              dragState.freeformPreviewTarget = { kind: 'grid', containerId: hitCtr.id, gridTarget };
              measuredHeights = { ...(dragState.initialMeasuredHeights || {}) };
              nodes = candidate;
              layout();
              syncPreviewMeasuredHeights(dragState);
              applyFreeformContainerPreview(dragState, hitCtr.id, true);
            }
          };
          if (key !== dragState.freeformPreviewKey) {
            const isBrandNewSplit = Boolean(gridTarget.makePartnerCol || gridTarget.insertNewCol);
            if (isBrandNewSplit && gridTarget._edgeHint) {
              if (gateColumnSplitPreview(dragState, key, gridTarget._edgeHint, applyGridPreview, { kind: 'grid', containerId: hitCtr.id, gridTarget })) {
                applyGridPreview();
              }
            } else {
              clearFreeformColHint(dragState);
              applyGridPreview();
            }
          } else {
            clearFreeformColHint(dragState);
          }
        } else {
          const sideTarget = cfg.layout === 'column'
            ? computeColumnSideDropTarget(origHitCtr, world.x, world.y, dragState)
            : null;
          if (sideTarget) {
            const key = `colside:${hitCtr.id}:${sideTarget.sidePartnerId}:${sideTarget.gridCol}:${sideTarget.gridY ?? 't'}`;
            const applySidePreview = () => {
              const candidate = applyFreeformContainerDrop(
                structuredClone(dragState.originalNodes),
                dragState.topDragIds,
                hitCtr.id,
                -1,
                null,
                sideTarget
              );
              if (candidate) {
                dragState.freeformPreviewKey = key;
                dragState.freeformPreviewTarget = { kind: 'grid', containerId: hitCtr.id, gridTarget: sideTarget };
                measuredHeights = { ...(dragState.initialMeasuredHeights || {}) };
                nodes = candidate;
                layout();
                syncPreviewMeasuredHeights(dragState);
                applyFreeformContainerPreview(dragState, hitCtr.id, true);
              }
            };
            if (key !== dragState.freeformPreviewKey) {
              if (gateColumnSplitPreview(dragState, key, sideTarget._edgeHint, applySidePreview, { kind: 'grid', containerId: hitCtr.id, gridTarget: sideTarget })) {
                applySidePreview();
              }
            } else {
              clearFreeformColHint(dragState);
            }
          } else {
            clearFreeformColHint(dragState);
            const insertIndex = computeContainerInsertIndex(origHitCtr, world.x, world.y, dragState);
            const key = `ctr:${hitCtr.id}:${insertIndex}`;
            if (key !== dragState.freeformPreviewKey) {
              const candidate = applyFreeformContainerDrop(
                structuredClone(dragState.originalNodes),
                dragState.topDragIds,
                hitCtr.id,
                insertIndex
              );
              if (candidate) {
                dragState.freeformPreviewKey = key;
                dragState.freeformPreviewTarget = { kind: 'structured', containerId: hitCtr.id, insertIndex };
                measuredHeights = { ...(dragState.initialMeasuredHeights || {}) };
                nodes = candidate;
                layout();
                syncPreviewMeasuredHeights(dragState);
                applyFreeformContainerPreview(dragState, hitCtr.id, true);
              }
            }
          }
        }
      } else {
        clearFreeformColHint(dragState);
        const key = 'canvas';
        if (key !== dragState.freeformPreviewKey) {
          dragState.freeformPreviewKey = key;
          dragState.freeformPreviewTarget = null;
          measuredHeights = { ...(dragState.initialMeasuredHeights || {}) };
          const startedInCtr = (dragState.topDragIds || []).some(tid => {
            const on = node(tid, dragState.originalNodes);
            return Boolean(on && on.parent !== null);
          });
          if (startedInCtr || JSON.stringify(nodes) !== (dragState.previewBaseJSON || dragState.originalJSON)) {
            if (dragState.fromToolbar || dragState.fromStash) {
              nodes = structuredClone(dragState.preToolbarNodes);
              layout();
              applyFreeformContainerPreview(dragState, null, false);
            } else {
              const candidate = applyFreeformContainerDrop(structuredClone(dragState.originalNodes), dragState.topDragIds, null);
              if (candidate) {
                nodes = candidate;
                layout();
                syncPreviewMeasuredHeights(dragState);
                applyFreeformContainerPreview(dragState, null, false);
              }
            }
          } else {
            syncFreeformDropSlot(dragState, null, false);
          }
        }
      }
      return;
    }
    if (dragState.active) {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const dt = Math.max(8, now - (dragState.lastMoveTime || now));
      const moveDist = Math.hypot(e.clientX - (dragState.lastX ?? e.clientX), e.clientY - (dragState.lastY ?? e.clientY));
      const instSpeed = (moveDist / dt) * 1000;
      const alpha = instSpeed > (dragState.speed || 0) ? 0.55 : 0.35;
      dragState.speed = (dragState.speed || 0) * (1 - alpha) + instSpeed * alpha;
      dragState.lastY = e.clientY;
      dragState.lastClientX = e.clientX;
      dragState.lastClientY = e.clientY;
      dragState.lastMoveTime = now;

      const inStashFocusMm = typeof window.isStashFocusActive === 'function' && window.isStashFocusActive();
      const mmHitStash = Boolean(!inStashFocusMm && dragState.stashDragKind && typeof hitStashDrawerAtClient === 'function' && hitStashDrawerAtClient(e.clientX, e.clientY));
      dragState.overStash = mmHitStash;
      updateGhostTransform(e.clientX, e.clientY, dragState);
      const stashDrawerElMm = document.getElementById('stash-drawer');
      if (stashDrawerElMm && stashDrawerElMm.classList.contains('open')) {
        const dRectMm = stashDrawerElMm.getBoundingClientRect();
        stashDrawerElMm.classList.toggle('is-edge-crossing', Math.abs(e.clientX - dRectMm.left) <= 42);
      } else if (stashDrawerElMm) {
        stashDrawerElMm.classList.remove('is-edge-crossing');
      }
      if (mmHitStash) {
        if (ghostEl) ghostEl.classList.add('is-over-stash-threshold');
        if (dragState.dwellTimer) {
          clearTimeout(dragState.dwellTimer);
          dragState.dwellTimer = 0;
        }
        previewNodeDrop(dragState, null);
        if (typeof window.updateDrawerTabDragDwell === 'function') {
          window.updateDrawerTabDragDwell(e.clientX, e.clientY, { itemKind: dragState.stashDragKind, mediaType: dragState.stashDragMediaType });
        }
        const dropFolderId = typeof hitStashFolderAtClient === 'function' ? hitStashFolderAtClient(e.clientX, e.clientY, dragState.stashDragKind, dragState.stashDragMediaType) : null;
        dragState.mindmapStashFolderId = dropFolderId;
        const ghostH = ghostEl ? (parseFloat(ghostEl.style.height) || ghostEl.offsetHeight || 100) : 100;
        if (typeof setStashDropArmed === 'function') {
          setStashDropArmed(true, { autoOpen: false, folderId: dropFolderId, itemKind: dragState.stashDragKind, mediaType: dragState.stashDragMediaType, ghostHeight: ghostH });
        }
        if (typeof scheduleStashEdgeAutoOpen === 'function') {
          scheduleStashEdgeAutoOpen(e.clientX, e.clientY, { itemKind: dragState.stashDragKind, mediaType: dragState.stashDragMediaType });
        }
        return;
      }
      if (dragState.mindmapStashFolderId !== undefined) dragState.mindmapStashFolderId = null;
      if (ghostEl) ghostEl.classList.remove('is-over-stash-threshold');
      if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);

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

function cleanupDrag(cancel = false, ev = null) {
  if (resizeState) {
    const info = resizeState;
    resizeState = null;
    $$('#nodes .node.is-resizing').forEach(el => el.classList.remove('is-resizing'));
    document.body.classList.remove('ls-cursor-nwse-resize');
    if (cancel) {
      nodes = info.originalNodes;
      settings = info.originalSettings;
      layout();
      render();
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive() && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ animate: true });
      }
    } else if (info.changed) {
      pushHistory({ nodes: info.originalNodes, settings: info.originalSettings });
      layout();
      persist();
      render();
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive() && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ animate: true });
      }
    } else {
      positionFloatBar();
    }
  }

  if (marqueeDrag) {
    const wasActive = marqueeDrag.active;
    const shiftHeld = marqueeDrag.shiftKey;
    const openSlot = marqueeDrag.pageOpenLineSlot || null;
    const fromFocusBackdrop = Boolean(marqueeDrag.fromFocusBackdrop);
    marqueeDrag = null;
    const box = $('#marquee-box');
    if (box) box.classList.remove('active');
    if (fromFocusBackdrop && !wasActive && !cancel && typeof window.closeStashFocus === 'function') {
      window.closeStashFocus();
    } else if (!wasActive && !shiftHeld && !cancel && openSlot) {
      commitPageOpenLineClick(openSlot);
    } else if (!wasActive && !shiftHeld && activeSelectedIds().length) {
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
    releaseCardPickup(info, info.active || info.selecting || cancel);
    document.body.classList.remove('sweeping-text');
    if (info.dwellTimer) {
      clearTimeout(info.dwellTimer);
      info.dwellTimer = 0;
    }
    if (info.selecting) {
      if (settlingGhost) settlingGhost.remove();
      if (cancel) window.getSelection()?.removeAllRanges();
      else { consumeDragClick(); syncTextSelectionToolbar(); }
    } else if (info.active && info.focusStashDrag) {
      if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(null);
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      $('#stash-drawer')?.classList.remove('is-edge-crossing');
      document.body.classList.remove('ls-cursor-grabbing');
      consumeDragClick();
      if (!cancel && info.overStash && typeof window.closeStashFocus === 'function') {
        const focusMeta = typeof window.getStashFocusMeta === 'function' ? window.getStashFocusMeta() : null;
        if (typeof window.syncStashFocusSessionToStore === 'function') {
          window.syncStashFocusSessionToStore({ refreshDrawer: false });
        }
        let targetFolderId = focusMeta?.folderId || null;
        if (focusMeta?.stashId && info.focusDropFolderId && info.focusDropFolderId !== targetFolderId && typeof moveStashItemToFolder === 'function') {
          if (moveStashItemToFolder(focusMeta.stashId, info.focusDropFolderId)) {
            targetFolderId = info.focusDropFolderId;
            const destFolder = typeof getStashFolder === 'function' ? getStashFolder(targetFolderId) : null;
            if (typeof toast === 'function') toast(`Moved to "${destFolder?.name || 'folder'}"`);
          }
        }
        $$('#nodes .node.is-focus-dragging-out').forEach(el => el.classList.remove('is-focus-dragging-out'));
        window.closeStashFocus({ animateToDrawer: true, prebuiltGhost: settlingGhost, targetFolderId });
        return;
      }
      // Dropped back on blank Focus Stage -> glide smoothly right back to center (no move, no duplicate!)
      const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(info.id) : info.id;
      const landedEl = document.querySelector(`#nodes .node[data-id="${safeId}"]`);
      if (settlingGhost && landedEl) {
        const rect = landedEl.getBoundingClientRect();
        settlingGhost.style.transition = '';
        settlingGhost.classList.remove('is-over-stash-threshold');
        settlingGhost.classList.add('is-focus-return-snap');
        void settlingGhost.offsetWidth;
        settlingGhost.style.transform = `translate3d(${rect.left.toFixed(1)}px, ${rect.top.toFixed(1)}px, 0) scale(1) rotate(0deg)`;
        let done = false;
        const finishReturn = () => {
          if (done) return;
          done = true;
          $$('#nodes .node.is-focus-dragging-out').forEach(el => el.classList.remove('is-focus-dragging-out'));
          settlingGhost.remove();
        };
        settlingGhost.addEventListener('transitionend', ev => {
          if (ev.target === settlingGhost && ev.propertyName === 'transform') finishReturn();
        });
        setTimeout(finishReturn, 250);
      } else {
        $$('#nodes .node.is-focus-dragging-out').forEach(el => el.classList.remove('is-focus-dragging-out'));
        if (settlingGhost) settlingGhost.remove();
      }
    } else if (info.active && info.freeformDrag) {
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const preDropRendered = structuredClone(renderedPositions);
      cancelDragAnim();
      if (info.mediaDropPreview && !cancel && info.moved && typeof settlePlacement === 'function') {
        settlePlacement(info.mediaDropPreview);
      }
      const mediaDropIndex = info.mediaDropPreview?.dropIndex;
      const pendingColSplitTarget = (!cancel && info.moved) ? (info.colEdgeDwell?.commitTarget || null) : null;
      clearMediaNodeDropPreview(info);
      clearFreeformDropIndicators();
      if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(null);
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      $$('#nodes .node.is-freeform-lifted').forEach(el => el.classList.remove('is-freeform-lifted'));
      $$('#nodes .node.is-drag-placeholder').forEach(el => el.classList.remove('is-drag-placeholder'));
      $$('#nodes .node.is-dragging-raf').forEach(el => el.classList.remove('is-dragging-raf'));
      $('#viewport')?.classList.remove('is-freeform-dragging');
      $('#stash-drawer')?.classList.remove('is-edge-crossing');
      document.body.classList.remove('ls-cursor-grabbing');
      consumeDragClick();

      const topIds = info.topDragIds || info.dragIds || [];
      let embeddedIntoCardId = null;
      let toolbarDroppedOutside = false;
      let deferredToolbarEditId = null;
      if (info.fromToolbar) {
        window._ffDragSuppressClickUntil = Date.now() + 260;
        if (!cancel && info.moved) {
          const vp = $('#viewport');
          const vpRect = vp ? vp.getBoundingClientRect() : null;
          const cx = info.lastClientX ?? info.startX;
          const cy = info.lastClientY ?? info.startY;
          const insideVp = vpRect && cx >= vpRect.left && cx <= vpRect.right && cy >= vpRect.top && cy <= vpRect.bottom;
          if (!insideVp) toolbarDroppedOutside = true;
        }
      }
      const reflowOpts = {
        branchTransition: {
          fromPositions: preDropRendered,
          enteredIds: [],
          skipIds: info.liftedIds || topIds,
          kind: 'reflow',
          duration: 175
        }
      };
      if (cancel || toolbarDroppedOutside) {
        if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
        nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
        layout();
        render(reflowOpts);
        if (info.fromStash && info.stashSourceEl) {
          info.stashSourceEl.classList.remove('is-stash-lifted', 'is-library-copy-source');
        }
        if (settlingGhost) {
          if (info.fromStash && typeof window._settleStashGhostBackToSlot === 'function') {
            window._settleStashGhostBackToSlot(settlingGhost, info.stashSourceEl);
          } else {
            settlingGhost.remove();
          }
        }
      } else if (info.moved) {
        const scale = pan.scale || 1;
        const dx = ((info.lastClientX ?? info.startX) - info.startX - (pan.x - (info.startPanX ?? pan.x))) / scale;
        const dy = ((info.lastClientY ?? info.startY) - info.startY - (pan.y - (info.startPanY ?? pan.y))) / scale;
        const target = (info.freeformPreviewTarget && info.freeformPreviewTarget.kind === 'stash-drawer')
          ? info.freeformPreviewTarget
          : (pendingColSplitTarget || info.freeformPreviewTarget);

        let committed = null;
        if (target && target.kind === 'stash-drawer' && info.fromStash) {
          if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
          if (info.initialPositions) positions = structuredClone(info.initialPositions);
          nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
          layout();
          render(reflowOpts);
          const dragKind = info.stashDragKind || 'card';
          const dragMediaType = info.stashDragMediaType || null;
          const activeScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
          const sourceScope = info.stashScope === 'library' ? 'library' : 'shelf';
          const destFid = target.folderId && typeof isFolderCompatibleWithKind === 'function' && isFolderCompatibleWithKind(target.folderId, dragKind, dragMediaType, activeScope)
            ? target.folderId
            : null;
          if (sourceScope !== activeScope && typeof copyDrawerItemBetweenScopes === 'function') {
            let duplicateExisting = null;
            const copied = copyDrawerItemBetweenScopes(info.stashSourceId, sourceScope, activeScope, {
              folderId: destFid || undefined,
              onDuplicate: ex => { duplicateExisting = ex; }
            });
            info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
            if (copied) {
              const destFolder = typeof getStashFolder === 'function' ? getStashFolder(copied.folderId, activeScope) : null;
              toast(`Copied "${copied.title}" to ${activeScope === 'library' ? 'Library' : 'Shelf'}${destFolder?.name ? ` (${destFolder.name})` : ''}`);
              if (settlingGhost && typeof window.settleGhostToStash === 'function') {
                window.settleGhostToStash(settlingGhost, copied.folderId, copied.id);
              } else if (settlingGhost) {
                settlingGhost.remove();
              }
              return;
            }
            if (duplicateExisting) {
              toast('Already in Library');
              if (settlingGhost && typeof window.settleGhostToStash === 'function') {
                window.settleGhostToStash(settlingGhost, duplicateExisting.folderId, duplicateExisting.id);
              } else if (settlingGhost) {
                settlingGhost.remove();
              }
              return;
            }
            if (activeScope === 'library' && dragKind !== 'media') {
              toast('Library holds media only — drop on Shelf instead');
            }
            if (settlingGhost) settlingGhost.remove();
            return;
          }
          if (destFid && destFid !== info.stashSourceFolderId && typeof moveStashItemToFolder === 'function' && moveStashItemToFolder(info.stashSourceId, destFid, { scope: sourceScope })) {
            const destFolder = typeof getStashFolder === 'function' ? getStashFolder(destFid, sourceScope) : null;
            toast(`Moved "${info.stashItemTitle || 'Block'}" to "${destFolder?.name || 'folder'}"`);
            if (settlingGhost && typeof window.settleGhostToStash === 'function') {
              window.settleGhostToStash(settlingGhost, destFid, null);
            } else if (settlingGhost) {
              settlingGhost.remove();
            }
            return;
          }
          if (settlingGhost && typeof window._settleStashGhostBackToSlot === 'function') {
            window._settleStashGhostBackToSlot(settlingGhost, info.stashSourceEl);
          } else {
            info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
            if (settlingGhost) settlingGhost.remove();
          }
          return;
        }
        if (target && target.kind === 'stash-drawer' && !info.fromToolbar) {
          if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
          if (info.initialPositions) positions = structuredClone(info.initialPositions);
          nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
          const dragKind = info.stashDragKind || 'card';
          const dragMediaType = info.stashDragMediaType || null;
          const activeScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
          const activeF = typeof window.getActiveStashFolderId === 'function' ? window.getActiveStashFolderId() : null;
          const candidateFolderId = target.folderId
            || (activeF && typeof isFolderCompatibleWithKind === 'function' && isFolderCompatibleWithKind(activeF, dragKind, dragMediaType, activeScope) ? activeF : null)
            || undefined;
          if (activeScope === 'library' && typeof copyNodesToMediaLibrary === 'function') {
            const libRes = copyNodesToMediaLibrary(topIds, { folderId: candidateFolderId });
            layout();
            render(reflowOpts);
            const savedItems = libRes.copied || libRes.items || [];
            const skippedDupCount = libRes.skippedDuplicates || 0;
            if (savedItems.length) {
              const actualFolderId = savedItems[0].folderId;
              const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, 'library')?.name || '') : '';
              const dest = fName ? `"${fName}"` : 'Library';
              const dupNote = skippedDupCount > 0 ? ` (${skippedDupCount} already in Library)` : '';
              toast((savedItems.length === 1 ? `Saved copy of "${savedItems[0].title}" to ${dest}` : `Saved ${savedItems.length} media items to ${dest}`) + dupNote);
              if (settlingGhost) {
                if (typeof window.settleGhostToStash === 'function') {
                  window.settleGhostToStash(settlingGhost, actualFolderId, savedItems[0].id);
                } else {
                  settlingGhost.remove();
                }
              }
              return;
            }
            if (skippedDupCount > 0) {
              toast(skippedDupCount === 1 ? 'Already in Library' : `${skippedDupCount} items already in Library`);
              const firstDup = libRes.duplicates?.[0];
              if (settlingGhost && firstDup && typeof window.settleGhostToStash === 'function') {
                window.settleGhostToStash(settlingGhost, firstDup.folderId, firstDup.id);
              } else if (settlingGhost) {
                settlingGhost.remove();
              }
              return;
            }
            if (libRes.rejectedNonMedia) {
              toast('Library holds media only — drop on Shelf instead');
            }
            if (settlingGhost) settlingGhost.remove();
            return;
          }
          const stashed = typeof stashNodesFromCanvas === 'function'
            ? stashNodesFromCanvas(topIds, { copy: Boolean((ev && ev.altKey) || info.lastAltKey), folderId: candidateFolderId })
            : [];
          if (stashed.length) {
            const actualFolderId = stashed[0].folderId;
            const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, 'shelf')?.name || '') : '';
            const dest = fName ? `"${fName}"` : 'shelf';
            toast(stashed.length === 1 ? `Saved "${stashed[0].title}" to ${dest}` : `Saved ${stashed.length} blocks to ${dest}`);
            if (settlingGhost) {
              if (typeof window.settleGhostToStash === 'function') {
                window.settleGhostToStash(settlingGhost, actualFolderId, stashed[0].id);
              } else {
                settlingGhost.remove();
              }
            }
            return;
          }
          layout();
          render(reflowOpts);
          if (settlingGhost) settlingGhost.remove();
          return;
        }
        if (info.fromStash && info.stashDragKind === 'media' && typeof window.tryAttachDrawerMediaAtClient === 'function') {
          const dropX = ev ? ev.clientX : (info.lastClientX ?? info.startX);
          const dropY = ev ? ev.clientY : (info.lastClientY ?? info.startY);
          const sourceScope = info.stashScope === 'library' ? 'library' : 'shelf';
          const sourceList = sourceScope === 'library'
            ? (typeof mediaLibraryItems !== 'undefined' ? mediaLibraryItems : [])
            : (typeof stashItems !== 'undefined' ? stashItems : []);
          const drawerItem = (sourceList || []).find(it => it && it.id === info.stashSourceId);
          if (drawerItem) {
            if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
            if (info.initialPositions) positions = structuredClone(info.initialPositions);
            nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
            const attached = window.tryAttachDrawerMediaAtClient(dropX, dropY, drawerItem, sourceScope, { keepInShelf: Boolean((ev && ev.altKey) || info.lastAltKey) });
            if (attached) {
              info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
              if (settlingGhost) settlingGhost.remove();
              return;
            }
          }
        }
        if (target && target.kind === 'table-cell') {
          committed = applyMediaNodeDropToTableCell(
            structuredClone(info.originalNodes),
            topIds,
            target.targetNodeId,
            target.tableKey || 'table',
            target.row,
            target.col
          );
          if (committed) {
            embeddedIntoCardId = target.targetNodeId;
            info._embeddedIntoTableCell = { nodeId: target.targetNodeId, row: target.row, col: target.col };
          }
        } else if (target && target.kind === 'card-media') {
          const finalDropIndex = mediaDropIndex !== undefined ? mediaDropIndex : target.dropIndex;
          const cardW = positions[target.targetCardId]?.width || info.initialPositions?.[target.targetCardId]?.width || 260;
          committed = applyMediaNodeDropToCard(
            structuredClone(info.originalNodes),
            topIds,
            target.targetCardId,
            finalDropIndex,
            { targetWidth: cardW }
          );
          if (committed) embeddedIntoCardId = target.targetCardId;
        } else if (target && target.kind === 'card-page-block') {
          const finalDropIndex = mediaDropIndex !== undefined ? mediaDropIndex : target.dropIndex;
          committed = absorbPageBlockIntoCard(
            structuredClone(info.originalNodes),
            topIds,
            target.targetCardId,
            finalDropIndex
          );
          if (committed) embeddedIntoCardId = target.targetCardId;
        } else if (target && target.kind === 'grid') {
          committed = applyFreeformContainerDrop(
            structuredClone(info.originalNodes),
            topIds,
            target.containerId,
            -1,
            null,
            target.gridTarget
          );
        } else if (target && target.kind === 'structured') {
          committed = applyFreeformContainerDrop(
            structuredClone(info.originalNodes),
            topIds,
            target.containerId,
            target.insertIndex
          );
        } else if (target && target.kind === 'free') {
          const ctrPos = positions[target.containerId] || info.initialPositions?.[target.containerId];
          const ctrNode = node(target.containerId, info.originalNodes);
          const pad = ctrNode?.container?.pad || 16;
          const singleGhostWorld = (topIds.length === 1 && Number.isFinite(info.grabOffsetX) && Number.isFinite(info.grabOffsetY))
            ? screenToWorld((info.lastClientX ?? info.startX) - info.grabOffsetX, (info.lastClientY ?? info.startY) - info.grabOffsetY)
            : null;
          const freeCoordsMap = {};
          for (const tid of topIds) {
            const orig = info.startOriginMap && info.startOriginMap[tid];
            if (!orig) continue;
            const wx = singleGhostWorld ? Math.round(singleGhostWorld.x) : Math.round(orig.x + dx);
            const wy = singleGhostWorld ? Math.round(singleGhostWorld.y) : Math.round(orig.y + dy);
            freeCoordsMap[tid] = {
              relX: ctrPos ? Math.max(pad, Math.round(wx - ctrPos.x)) : pad,
              relY: ctrPos ? Math.max(CONTAINER_HEADER_H + pad, Math.round(wy - ctrPos.y)) : (CONTAINER_HEADER_H + pad)
            };
          }
          committed = applyFreeformContainerDrop(
            structuredClone(info.originalNodes),
            topIds,
            target.containerId,
            -1,
            freeCoordsMap
          );
        } else {
          const singleGhostWorld = (topIds.length === 1 && Number.isFinite(info.grabOffsetX) && Number.isFinite(info.grabOffsetY))
            ? screenToWorld((info.lastClientX ?? info.startX) - info.grabOffsetX, (info.lastClientY ?? info.startY) - info.grabOffsetY)
            : null;
          const freeCoordsMap = {};
          for (const tid of topIds) {
            const orig = info.startOriginMap && info.startOriginMap[tid];
            if (!orig) continue;
            freeCoordsMap[tid] = {
              x: singleGhostWorld ? Math.round(singleGhostWorld.x) : Math.round(orig.x + dx),
              y: singleGhostWorld ? Math.round(singleGhostWorld.y) : Math.round(orig.y + dy)
            };
          }
          committed = applyFreeformContainerDrop(
            structuredClone(info.originalNodes),
            topIds,
            null,
            -1,
            freeCoordsMap
          );
        }

        if (committed) {
          nodes = committed;
          const changed = JSON.stringify(nodes) !== info.originalJSON;
          if (changed) {
            pushHistory({ nodes: info.preToolbarNodes || info.originalNodes, settings: structuredClone(settings) });
            if (info.fromStash) {
              const isFromLibrary = info.stashScope === 'library';
              const keepInShelf = isFromLibrary || Boolean((ev && ev.altKey) || info.lastAltKey);
              if (!keepInShelf && typeof removeStashItem === 'function') {
                removeStashItem(info.stashSourceId, { skipHistory: true, silent: true, scope: 'shelf' });
              } else {
                info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
              }
            }
            if (embeddedIntoCardId) {
              delete measuredHeights[embeddedIntoCardId];
              setSelection([embeddedIntoCardId], embeddedIntoCardId);
            } else if ((info.fromToolbar || info.fromStash) && topIds[0]) {
              setSelection([topIds[0]], topIds[0]);
              if (info.fromToolbar && info.toolbarKind === 'card') {
                if (settlingGhost && !reducedMotion) {
                  deferredToolbarEditId = topIds[0];
                } else {
                  editingNodeId = topIds[0];
                  editingSubtitle = false;
                  pendingEditPoint = null;
                }
              }
            }
            layout();
            persist();
            render(embeddedIntoCardId ? {} : reflowOpts);
            if (info.fromStash && typeof renderStashDrawer === 'function') renderStashDrawer();
            if (embeddedIntoCardId) {
              const hostCard = node(embeddedIntoCardId);
              const mediaType = node(topIds[0], info.originalNodes)?.media?.mediaType;
              const isPageBlk = Boolean(info.isPageBlockDrag);
              const mediaKindLabel = isPageBlk ? 'text block' : (mediaType === 'video' ? 'video' : (mediaType === 'audio' ? 'audio' : (mediaType === 'pdf' ? 'PDF' : (mediaType === 'embed' ? 'embed' : (mediaType === 'gallery' ? 'gallery' : 'photo')))));
              if (info._embeddedIntoTableCell) {
                toast(`Added ${mediaKindLabel} to table cell`);
              } else {
                toast(`Added ${mediaKindLabel} to "${hostCard?.title || 'Card'}"`);
              }
            } else if (info.fromStash) {
              toast(info.stashScope === 'library'
                ? `Added copy of "${info.stashItemTitle || 'Asset'}" to canvas`
                : `Placed "${info.stashItemTitle || 'Block'}" on canvas`);
            }
          } else {
            if (info.fromStash) info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
            layout();
            render(reflowOpts);
          }
        } else {
          if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
          nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
          if (info.fromStash) info.stashSourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
          layout();
          render(reflowOpts);
        }
      } else {
        if (info.initialMeasuredHeights) measuredHeights = { ...info.initialMeasuredHeights };
        nodes = structuredClone(info.preToolbarNodes || info.originalNodes);
        layout();
        render(reflowOpts);
      }

      if (!cancel && !toolbarDroppedOutside && settlingGhost && !reducedMotion) {
        const landedEls = (info.liftedIds || info.dragIds || []).map(did => {
          const safeDid = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(did) : did;
          return document.querySelector(`#nodes .node[data-id="${safeDid}"]`);
        }).filter(Boolean);
        if (landedEls.length) {
          let targetLeft = Infinity;
          let targetTop = Infinity;
          landedEls.forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.left < targetLeft) targetLeft = r.left;
            if (r.top < targetTop) targetTop = r.top;
            el.style.transition = 'none';
            el.style.opacity = '0';
          });
          settlingGhost.classList.add('settling');
          void settlingGhost.offsetWidth;
          settlingGhost.style.transform = `translate3d(${targetLeft.toFixed(1)}px, ${targetTop.toFixed(1)}px, 0) scale(1) rotate(0deg)`;
          let handedOff = false;
          const finishHandoff = () => {
            if (handedOff) return;
            handedOff = true;
            landedEls.forEach(el => {
              if (el.isConnected) {
                // Commit opacity: 1 synchronously while transition is still 'none' to prevent any opacity fade flicker
                el.style.opacity = '';
                void el.offsetHeight;
              }
            });
            settlingGhost.remove();
            requestAnimationFrame(() => {
              landedEls.forEach(el => {
                if (el.isConnected) el.style.transition = '';
              });
              if (deferredToolbarEditId && node(deferredToolbarEditId)) {
                editingNodeId = deferredToolbarEditId;
                editingSubtitle = false;
                pendingEditPoint = null;
                render();
              }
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
    } else if (info.active) {
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(null);
      if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      $('#stash-drawer')?.classList.remove('is-edge-crossing');
      consumeDragClick();
      if (!cancel && info.overStash && info.stashDragKind && typeof stashNodesFromCanvas === 'function') {
        finishNodeDrag(info, true);
        const activeScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
        const activeF = typeof window.getActiveStashFolderId === 'function' ? window.getActiveStashFolderId() : null;
        const candidateFolderId = info.mindmapStashFolderId
          || (activeF && typeof isFolderCompatibleWithKind === 'function' && isFolderCompatibleWithKind(activeF, info.stashDragKind, info.stashDragMediaType, activeScope) ? activeF : null)
          || undefined;
        if (activeScope === 'library' && typeof copyNodesToMediaLibrary === 'function') {
          const libRes = copyNodesToMediaLibrary([info.id], { folderId: candidateFolderId });
          const savedItems = libRes.copied || libRes.items || [];
          if (savedItems.length) {
            const actualFolderId = savedItems[0].folderId;
            const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, 'library')?.name || '') : '';
            toast(`Saved copy of "${savedItems[0].title}" to ${fName ? `"${fName}"` : 'Library'}`);
            if (settlingGhost && typeof window.settleGhostToStash === 'function') {
              window.settleGhostToStash(settlingGhost, actualFolderId, savedItems[0].id);
            } else if (settlingGhost) {
              settlingGhost.remove();
            }
          } else if (libRes.skippedDuplicates > 0) {
            toast('Already in Library');
            const firstDup = libRes.duplicates?.[0];
            if (settlingGhost && firstDup && typeof window.settleGhostToStash === 'function') {
              window.settleGhostToStash(settlingGhost, firstDup.folderId, firstDup.id);
            } else if (settlingGhost) {
              settlingGhost.remove();
            }
          } else {
            if (libRes.rejectedNonMedia) toast('Library holds media only — drop on Shelf instead');
            if (settlingGhost) settlingGhost.remove();
          }
          return;
        }
        const stashed = stashNodesFromCanvas([info.id], { copy: Boolean(ev && ev.altKey), folderId: candidateFolderId });
        if (stashed.length) {
          const actualFolderId = stashed[0].folderId;
          const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, 'shelf')?.name || '') : '';
          toast(`Saved "${stashed[0].title}" to ${fName ? `"${fName}"` : 'shelf'}`);
          if (settlingGhost && typeof window.settleGhostToStash === 'function') {
            window.settleGhostToStash(settlingGhost, actualFolderId, stashed[0].id);
          } else if (settlingGhost) {
            settlingGhost.remove();
          }
          return;
        }
        if (settlingGhost) settlingGhost.remove();
        return;
      }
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
    } else {
      if (settlingGhost) settlingGhost.remove();
      if (!cancel && info.fromCardLayer) {
        consumeDragClick();
        if (info.sectionQuickWriteId) {
          clearPickupDepth();
          const targetCtr = node(info.sectionQuickWriteId);
          if (targetCtr && isCanvasContainer(targetCtr) && children(targetCtr.id).length === 0) {
            if (editingNodeId) commitInlineEdit(true);
            if (editingNoteId) commitNoteEdit(true);
            addCardToContainer(targetCtr.id, { pageBlock: true, edit: true });
          }
        } else if (typeof isPageTextBlock === 'function' && isPageTextBlock(node(info.id))) {
          const host = info.textHost?.isConnected ? info.textHost : info.cardEl?.querySelector('.node-title');
          if (host) {
            clearPickupDepth();
            if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
            activateCardText(host);
            placeCaretAtPoint(host, info.startX, info.startY);
          }
        } else if (info.label?.isConnected) {
          clearPickupDepth();
          placeCaretAtPoint(info.label, info.startX, info.startY);
        } else if (info.textHost?.isConnected) {
          clearPickupDepth();
          activateCardText(info.textHost);
          placeCaretAtPoint(info.textHost, info.startX, info.startY);
        } else if (info.clickTextHost?.isConnected) {
          clearPickupDepth();
          activateCardText(info.clickTextHost);
          setCaretOffset(info.clickTextHost, info.clickTextHost.textContent.length);
        } else if (info.textboxBody?.isConnected) {
          clearPickupDepth();
          const editors = info.textboxBody.querySelectorAll('[data-textbox-editor]');
          const last = editors[editors.length - 1];
          if (last) {
            activateCardText(last);
            setCaretOffset(last, last.textContent.length);
          } else {
            const target = node(info.id);
            const tbBlk = target?.blocks?.find(b => b.id === info.textboxBody.dataset.textboxBody && b.textBox);
            if (tbBlk) {
              pushHistory();
              const para = bulletRow({ type: 'text', text: '', done: false }, '');
              target.blocks.push(para);
              tbBlk.children.push(para.id);
              focusCardBlock(target, para.id, 0);
            }
          }
        } else {
          const hadEdit = Boolean(editingNodeId && editingNodeId !== info.id) || Boolean(editingNoteId && editingNoteId !== info.id);
          if (editingNodeId) commitInlineEdit(true);
          if (editingNoteId) commitNoteEdit(true);
          if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
          setSelection([info.id], info.id);
          if (hadEdit) render();
          else updateSelectionClasses();
        }
      } else if (!cancel && info.videoSurfaceEl?.isConnected) {
        setSelection([info.id], info.id);
        updateSelectionClasses();
        window.__lsVideoToggle?.(info.videoSurfaceEl);
      }
    }
  } else if (settlingGhost) {
    settlingGhost.remove();
  }
  document.body.classList.remove('ls-video-gesturing');

  if (panDrag) {
    panDrag = null;
    $('#viewport').classList.remove('panning');
  }
}

window.addEventListener('pointerup', ev => cleanupDrag(false, ev));
window.addEventListener('pointercancel', () => cleanupDrag(true));
window.addEventListener('blur', () => cleanupDrag(true));

$('#viewport').addEventListener('wheel', e => {
  e.preventDefault();
  cancelCameraPanAnim();
  if (typeof isPageMode === 'function' && isPageMode() && typeof getPageScrollBounds === 'function') {
    const b = getPageScrollBounds();
    if (!b) return;
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 32;
    else if (e.deltaMode === 2) dy *= b.vh * 0.85;
    if (!dy && e.deltaX) dy = e.deltaX;
    if (!dy) return;
    if (!pageScrollState.initialized) syncPageScrollTarget(pan.y);
    pageScrollState.targetY = Math.max(b.minPanY, Math.min(b.maxPanY, pageScrollState.targetY - dy));
    startPageScrollSpring();
    return;
  }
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

function copySelectedObjects() {
  if (selectedStructTarget && selectedStructTarget.blockIds && selectedStructTarget.blockIds.length) {
    return performStructuralAction('copy');
  }
  const ids = activeSelectedIds();
  if (!ids.length) return false;
  const bundle = captureNodeBundle(ids);
  if (!bundle) return false;
  appClipboard = bundle;
  const count = bundle.sourceRootIds.length;
  toast(count > 1 ? `Copied ${count} cards` : 'Copied card');
  return true;
}

function pasteClipboardObjects() {
  if (!appClipboard) return false;
  if (appClipboard.kind === 'blocks') {
    if (selectedStructTarget && selectedStructTarget.blockIds && selectedStructTarget.blockIds.length) {
      return performStructuralAction('paste');
    }
    const targetId = selectedId && node(selectedId) ? selectedId : activeSelectedIds()[0];
    const target = targetId ? node(targetId) : null;
    if (!target) return false;
    const cardEl = $(`.node[data-id="${CSS.escape(target.id)}"]`);
    if (cardEl && typeof flushCardLiveEditorsToModel === 'function') {
      flushCardLiveEditorsToModel(target, cardEl);
    }
    pushHistory();
    const pastedIds = pasteBlockBundleToNode(target, appClipboard, {});
    if (!pastedIds.length) {
      history.pop();
      return false;
    }
    delete measuredHeights[target.id];
    layout();
    persist();
    render();
    const firstNew = (target.blocks || []).find(b => b.id === pastedIds[0]);
    const nextKind = (firstNew && firstNew.kind === 'container' && !firstNew.textBox) ? 'container' : 'block';
    if (typeof selectStructuralTarget === 'function') {
      selectStructuralTarget(target.id, pastedIds, nextKind);
    }
    toast(pastedIds.length > 1 ? `Pasted ${pastedIds.length} objects` : 'Pasted');
    return true;
  }
  if (appClipboard.kind === 'nodes') {
    if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) return false;
    const anchorId = (selectedStructTarget?.nodeId && node(selectedStructTarget.nodeId))
      ? selectedStructTarget.nodeId
      : ((selectedId && node(selectedId)) ? selectedId : rootNode()?.id);
    if (!anchorId) return false;
    if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
    pushHistory();
    const createdIds = pasteNodeBundle(appClipboard, anchorId);
    if (!createdIds.length) {
      history.pop();
      return false;
    }
    setSelection(createdIds, createdIds[0]);
    layout();
    persist();
    render();
    ensureVisible(createdIds[0]);
    toast(createdIds.length > 1 ? `Pasted ${createdIds.length} cards` : 'Pasted card');
    return true;
  }
  return false;
}

function cutSelectedObjects() {
  if (selectedStructTarget && selectedStructTarget.blockIds && selectedStructTarget.blockIds.length) {
    if (!performStructuralAction('copy')) return false;
    const deleted = performStructuralAction('delete');
    if (deleted) toast('Cut to clipboard');
    return deleted;
  }
  const freeform = isFreeformMode();
  const ids = activeSelectedIds().filter(id => {
    const item = node(id);
    return item && (freeform || item.parent !== null);
  });
  if (!ids.length) {
    if (activeSelectedIds().length) toast('Root node cannot be cut');
    return false;
  }
  const bundle = captureNodeBundle(ids);
  if (!bundle) return false;
  appClipboard = bundle;
  deleteNode(ids[0]);
  toast(ids.length > 1 ? `Cut ${ids.length} cards` : 'Cut card');
  return true;
}

function openContextMenuAt(clientX, clientY) {
  const sel = node(selectedId);
  if (!sel) return;
  const freeform = isFreeformMode();
  const isFramelessAudio = typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(sel);
  const menu = $('#context-menu');
  const pasteBtn = $('#ctx-paste-btn');
  if (pasteBtn) pasteBtn.disabled = !appClipboard;
  const hideHierarchy = freeform || isFramelessAudio;
  ['child', 'sibling', 'fold'].forEach(act => {
    const b = menu.querySelector(`[data-ctx="${act}"]`);
    if (b) b.style.display = hideHierarchy ? 'none' : '';
  });
  ['note', 'reset-style'].forEach(act => {
    const b = menu.querySelector(`[data-ctx="${act}"]`);
    if (b) b.style.display = isFramelessAudio ? 'none' : '';
  });
  const copyBtn = menu.querySelector('[data-ctx="copy"]');
  if (copyBtn) copyBtn.innerHTML = isFramelessAudio ? 'Copy <span>⌘C</span>' : 'Copy card <span>⌘C</span>';
  const dupBtn = menu.querySelector('[data-ctx="duplicate"]');
  if (dupBtn) dupBtn.innerHTML = isFramelessAudio ? 'Duplicate <span>⌘D</span>' : 'Duplicate card <span>⌘D</span>';
  const saveLibBtn = menu.querySelector('[data-ctx="save-to-library"]');
  if (saveLibBtn) saveLibBtn.style.display = (typeof isCanvasMedia === 'function' && isCanvasMedia(sel)) ? '' : 'none';
  const delBtn = menu.querySelector('[data-ctx="delete"]');
  if (delBtn) delBtn.innerHTML = isFramelessAudio ? 'Delete <span>⌫</span>' : 'Delete node <span>⌫</span>';
  const selectEl = $('#ctx-parent');
  const parentLabel = selectEl ? selectEl.previousElementSibling : null;
  const parentSep = selectEl ? selectEl.nextElementSibling : null;
  if (selectEl) selectEl.style.display = hideHierarchy ? 'none' : '';
  if (parentLabel && parentLabel.classList.contains('ctx-label')) parentLabel.style.display = hideHierarchy ? 'none' : '';
  if (parentSep && parentSep.classList.contains('ctx-sep')) parentSep.style.display = hideHierarchy ? 'none' : '';
  if (!hideHierarchy && selectEl) {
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
  if (isFreeformMode()) return;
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
  if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) return null;
  const orig = node(id);
  if (!orig) return null;
  const freeform = isFreeformMode();
  pushHistory();
  if (freeform) {
    const copy = structuredClone(orig);
    const newId = uid();
    copy.id = newId;
    copy.parent = null;
    copy.x = Math.round((Number.isFinite(Number(orig.x)) ? Number(orig.x) : 0) + 28);
    copy.y = Math.round((Number.isFinite(Number(orig.y)) ? Number(orig.y) : 0) + 28);
    copy.title = `${orig.title} copy`;
    if (copy.titleHtml) copy.titleHtml = `${copy.titleHtml} copy`;
    nodes.push(normalizeNode(copy));
    setSelection([newId], newId);
    layout();
    persist();
    render();
    ensureVisible(newId);
    toast('Duplicated card');
    return newId;
  }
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
    const seqTpl = typeof sequenceTemplateForNode === 'function' ? sequenceTemplateForNode(copy) : null;
    if (seqTpl && copy.style) {
      copy.style.templateId = seqTpl.id;
      delete copy.style.manualSequenceKeys;
    }
    return normalizeNode(copy);
  });
  const origIdx = nodes.findIndex(n => n.id === orig.id);
  nodes.splice(origIdx >= 0 ? origIdx + 1 : nodes.length, 0, ...clones);
  if (typeof syncSequenceSiblingStyles === 'function') syncSequenceSiblingStyles();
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
  const targetIds = (Array.isArray(ids) && ids.length ? ids : activeSelectedIds())
    .filter(id => {
      const n = node(id);
      return Boolean(n && !(typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(n)));
    });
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
    if (!n) return;
    if (typeof stripInlineFontFamilyFromNode === 'function') stripInlineFontFamilyFromNode(n);
    if (n.style) {
      typoKeys.forEach(k => { delete n.style[k]; });
      if (!Object.keys(n.style).length) delete n.style;
    }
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
  const selNode = node(selectedId);
  const isFramelessAudio = Boolean(selNode && typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(selNode));
  if (act === 'rename') {
    if (isFramelessAudio) {
      if (typeof openAudioEditModal === 'function') openAudioEditModal(selectedId);
    } else {
      beginTitleEdit(selectedId, false);
    }
  }
  else if (act === 'copy') copySelectedObjects();
  else if (act === 'paste') pasteClipboardObjects();
  else if (act === 'duplicate') duplicateNode(selectedId);
  else if (act === 'child' && !isFramelessAudio) addChild(selectedId);
  else if (act === 'sibling' && !isFramelessAudio) addSibling(selectedId);
  else if (act === 'note' && !isFramelessAudio) { beginNoteEdit(selectedId); }
  else if (act === 'fold' && !isFramelessAudio) toggleFold(selectedId);
  else if (act === 'reset-style' && !isFramelessAudio) resetNodeAppearance(activeSelectedIds());
  else if (act === 'save-to-library') {
    if (typeof copyNodesToMediaLibrary === 'function') {
      const res = copyNodesToMediaLibrary([selectedId]);
      const savedItems = res.copied || res.items || [];
      if (savedItems.length) {
        toast(`Saved "${savedItems[0].title}" to Library`);
      } else if (res.skippedDuplicates > 0) {
        toast('Already in Library');
      } else {
        toast('Only media assets can be saved to Library');
      }
    }
  }
  else if (act === 'delete') {
    if (typeof requestSafeDelete === 'function') requestSafeDelete(selectedId);
    else deleteNode(selectedId);
  }
});

$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);


document.addEventListener('click', e => {
  if (typeof handleFontSystemOutsideClick === 'function') {
    handleFontSystemOutsideClick(e);
  }
  const inFontPopup = Boolean(e.target.closest('#font-dropdown, #font-bookmark-popover, #font-browser-popup, #font-library-popup, #font-lib-ctx-menu, [data-open-font-dropdown], [data-open-font-browser], [data-open-font-library], #sel-tb-font, #sel-font-drawer'));
  const inToolbarTrigger = Boolean(e.target.closest('.dd-panel, .dd-sub, .sel-inline-drawer, [data-dd], [data-map-tool-dd], [data-sub-dd], [data-sel-sub], [data-float="storage"], [data-float="datablock"], [data-float="text"], [data-float="line"], [data-float="card"], [data-float="card-layout"], [data-float="effects"], #db-visualiser, #db-group-peek, #db-safe-delete-popover, #databases-overlay, #btn-databases-view, #btn-main-more, #btn-connectors-library-trigger'));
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
  if (selectedStructTarget && !inFontPopup && !e.target.closest('#text-selection-toolbar, .dd-sub, [data-select-container], [data-ctr-resize], .is-struct-selected')) {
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
  if (e.target.closest?.('.ls-video-trimbar, .ls-video-surface')) return;
  if (typeof handleFontSystemKeydown === 'function' && handleFontSystemKeydown(e)) return;
  const ae = document.activeElement;
  const inTextField = Boolean(ae && (['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) || ae.isContentEditable));
  if (e.key === ' ' && !inTextField) {
    if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const selVinyl = typeof getSelectedVinylAudioNode === 'function' ? getSelectedVinylAudioNode() : null;
      vinylSpacePendingNodeId = selVinyl ? selVinyl.id : null;
    } else {
      vinylSpacePendingNodeId = null;
    }
    spaceHeld = true;
    $('#viewport').classList.add('panning');
    return;
  }
  if (e.key === 'Escape') {
    const studioHomeEl = $('#studio-home');
    if (studioHomeEl && studioHomeEl.classList.contains('open')) {
      if (ae && ae.classList && ae.classList.contains('home-doc-rename-input')) return;
      if (typeof closeStudioHome === 'function') closeStudioHome();
      return;
    }
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode && typeof setPageReadingMode === 'function') {
      setPageReadingMode(false);
      return;
    }
    if (mediaResizeDrag || ctrResizeDrag || rowDividerDrag || ccDividerDrag || tableCtrl.gesture) { cancelCardInteractions(); return; }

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
    if (!hadOverlay && selectedStructTarget) {
      if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
      return;
    }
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

  if ($('#studio-home')?.classList.contains('open')) return;
  if (typeof pageReadingMode !== 'undefined' && pageReadingMode && !inTextField) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      scrollPageByViewport(e.key === 'PageDown' || e.key === ' ' ? -0.78 : -0.18);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      scrollPageByViewport(e.key === 'PageUp' ? 0.78 : 0.18);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      scrollPageToFraction(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      scrollPageToFraction(1);
      return;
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
    if (isFreeformMode() || !selectedId || !node(selectedId)) return;
    e.preventDefault();
    toggleFold(selectedId);
    return;
  }

  // Let Level-2 table keyboard navigation / cell deletion run undisturbed when a table is entered
  if (tableCtrl.enteredNodeId) return;

  const lowerKey = e.key.toLowerCase();
  if (mod && !e.altKey && !$('#help-modal.open') && !$('#search-modal.open')) {
    if (lowerKey === 'c') {
      if (copySelectedObjects()) { e.preventDefault(); return; }
    } else if (lowerKey === 'v') {
      if (pasteClipboardObjects()) { e.preventDefault(); return; }
    } else if (lowerKey === 'x') {
      if (cutSelectedObjects()) { e.preventDefault(); return; }
    } else if (lowerKey === 'd') {
      if (selectedStructTarget && selectedStructTarget.blockIds?.length) {
        e.preventDefault();
        performStructuralAction('duplicate');
        return;
      }
      if (selectedId && node(selectedId)) {
        e.preventDefault();
        duplicateNode(selectedId);
        return;
      }
    }
  }

  const selVinyl = typeof getSelectedVinylAudioNode === 'function' ? getSelectedVinylAudioNode() : null;
  if (selVinyl && !mod && !e.altKey && !$('#help-modal.open') && !$('#search-modal.open')) {
    const kLower = e.key.toLowerCase();
    if (kLower === 's') {
      e.preventDefault();
      const foundV = findAudioBlockEntry(selVinyl.id);
      if (foundV) patchAudioEntry(foundV, { shuffle: !foundV.blk.shuffle });
      return;
    }
    if (kLower === 'l') {
      e.preventDefault();
      const foundV = findAudioBlockEntry(selVinyl.id);
      if (foundV) {
        const curMode = foundV.blk.loopMode || (foundV.blk.repeat ? 'one' : 'off');
        const nextMode = curMode === 'off' ? 'all' : (curMode === 'all' ? 'one' : 'off');
        const entryV = audioPlayerRegistry.get(foundV.id);
        if (entryV && entryV.audio) entryV.audio.loop = (nextMode === 'one');
        patchAudioEntry(foundV, { loopMode: nextMode, repeat: nextMode !== 'off' });
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (e.shiftKey) {
        stepAudioTrack(selVinyl.id, selVinyl.id, dir, false);
      } else {
        const foundV = findAudioBlockEntry(selVinyl.id);
        if (foundV) {
          const dur = getAudioBlockDuration(foundV.id, foundV.blk.duration || 0);
          const cur = getAudioBlockCurrentTime(foundV.id, foundV.blk.currentTime || 0);
          const nextTime = Math.max(0, Math.min(dur > 0 ? dur : cur + 5, cur + dir * 5));
          foundV.blk.currentTime = Math.round(nextTime * 10) / 10;
          const entryV = audioPlayerRegistry.get(foundV.id);
          if (entryV && entryV.audio && entryV.src) {
            try { entryV.audio.currentTime = foundV.blk.currentTime; } catch {}
          }
          syncSingleAudioPlayerDOM(foundV.id);
          persist();
        }
      }
      return;
    }
  }

  const action=cardKeyAction(e);
  if (action) {
    if (!selectedId || !node(selectedId) || tableCtrl.enteredNodeId || $('#help-modal.open') || $('#search-modal.open')) return;
    if (ae?.matches('button,a,[role="button"]')) return;
    e.preventDefault();
    if (e.repeat && (action==='body'||action==='sibling')) return;
    if (action==='sibling') {
      if (!isFreeformMode()) createRelatedCard(selectedId,action);
    } else {
      enterBody(node(selectedId),action==='indent'?1:action==='outdent'?-1:0);
      if (action==='body' && !isFreeformMode()) pendingChild={id:selectedId};
    }
  } else if (e.key === 'F2') {
    if (!selectedId || !node(selectedId)) return;
    e.preventDefault();
    beginTitleEdit(selectedId, false);
  } else if (e.key === 'Backspace' || e.key === 'Delete') {
    if ($('#help-modal.open') || $('#search-modal.open') || (typeof isDatabasesOverlayOpen === 'function' && isDatabasesOverlayOpen())) return;
    if (selectedStructTarget && selectedStructTarget.blockIds && selectedStructTarget.blockIds.length) {
      e.preventDefault();
      performStructuralAction('delete');
      return;
    }
    const selCards = activeSelectedIds();
    if (!selCards.length) return;
    e.preventDefault();
    const delTargetId = selectedId && node(selectedId) ? selectedId : selCards[0];
    if (typeof requestSafeDelete === 'function') requestSafeDelete(delTargetId);
    else deleteNode(delTargetId);
  } else if (e.key === '?') {
    e.preventDefault();
    $('#help-modal').classList.add('open');
  } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    navigateSpatial(e.key);
  } else if (!mod && !e.altKey && e.key.length === 1 && e.key !== ' ' && selectedId && node(selectedId) && !selectedStructTarget) {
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
    const pendingId = vinylSpacePendingNodeId;
    vinylSpacePendingNodeId = null;
    spaceHeld = false;
    if (!panDrag) $('#viewport').classList.remove('panning');
    if (pendingId && !panDrag && typeof toggleAudioPlayback === 'function') {
      const selV = typeof getSelectedVinylAudioNode === 'function' ? getSelectedVinylAudioNode() : null;
      if (selV && selV.id === pendingId) {
        toggleAudioPlayback(pendingId, pendingId);
      }
    }
  }
});


function toggleOrSelectStructural(nid, bid, kind, shiftKey) {
  if (shiftKey && selectedStructTarget && selectedStructTarget.nodeId === nid) {
    const cur = selectedStructTarget.blockIds.slice();
    const idx = cur.indexOf(bid);
    if (idx >= 0) cur.splice(idx, 1);
    else cur.push(bid);
    if (cur.length) selectStructuralTarget(nid, cur, cur.length === 1 ? kind : 'block');
    else clearStructuralSelection();
    return;
  }
  selectStructuralTarget(nid, [bid], kind);
}

// Deliberate structural selection click listener on #nodes (NEVER on hover!)
const structNodesEl = $('#nodes');
if (structNodesEl) {
  structNodesEl.addEventListener('click', e => {
    if (e.target.closest('[data-ctr-resize], [data-media-resize], [data-row-divider]')) return;
    // 1. Clicking a container header selects that container structurally (excluding title/badge edit & mini buttons)
    const ctrHead = e.target.closest('.card-container-head[data-select-container]');
    if (ctrHead && !e.target.closest('.card-container-title, .card-container-badge, .card-container-btn, .mini-tbl-btn')) {
      e.stopPropagation();
      const cid = ctrHead.dataset.selectContainer;
      const nid = ctrHead.dataset.selectNode || ctrHead.closest('.node')?.dataset?.id;
      if (nid && cid) toggleOrSelectStructural(nid, cid, 'container', e.shiftKey);
      return;
    }
    // 2. Clicking an empty container placeholder or container frame/body background selects that container (even when headerless!)
    const emptyCtr = e.target.closest('.card-container-empty');
    const directCtr = emptyCtr
      ? emptyCtr.closest('.card-container-block[data-container-id]')
      : (e.target.matches('.card-container-block[data-container-id], .card-container-body[data-container-body]')
        ? e.target.closest('.card-container-block[data-container-id]')
        : null);
    if (directCtr) {
      const cid = directCtr.dataset.containerId;
      const nid = directCtr.dataset.customNode || directCtr.closest('.node')?.dataset?.id;
      if (nid && cid) {
        e.stopPropagation();
        toggleOrSelectStructural(nid, cid, 'container', e.shiftKey);
        return;
      }
    }
    // 3. Clicking a list wrapper border directly selects the list container structurally
    const listWrap = e.target.matches('.card-bullet-list[data-list-id]') ? e.target : null;
    if (listWrap) {
      const nid = listWrap.closest('.node')?.dataset?.id;
      const lid = listWrap.dataset.listId;
      if (nid && lid) {
        e.stopPropagation();
        toggleOrSelectStructural(nid, lid, 'container', e.shiftKey);
        return;
      }
    }
    // 4. Clicking a non-interactive area of an image/video/stationery widget selects that block structurally
    const mediaOrWidget = e.target.closest('.card-media-block[data-custom-block], .cw-stationery-wrap[data-custom-block]');
    if (mediaOrWidget && !e.target.closest('button, input, textarea, select, a, [contenteditable=true], .card-video-form, .card-audio-seek, .card-audio-source-bar, .card-audio-cover, [data-audio-act], [data-audio-title], .cw-img-slot')) {
      const bid = mediaOrWidget.dataset.customBlock;
      const nid = mediaOrWidget.dataset.customNode || mediaOrWidget.closest('.node')?.dataset?.id;
      if (nid && bid) {
        e.stopPropagation();
        toggleOrSelectStructural(nid, bid, 'block', e.shiftKey);
        return;
      }
    }
    // 5. Shift+click on any inner block selects or toggles it structurally
    if (e.shiftKey) {
      const blkEl = e.target.closest('.card-inner-block[data-inner-block]');
      const bid = blkEl?.dataset?.innerBlock;
      const nid = blkEl?.closest('.node')?.dataset?.id;
      if (nid && bid && bid !== 'head') {
        e.stopPropagation();
        e.preventDefault();
        const isCtr = Boolean(blkEl.querySelector(':scope > .card-container-block, :scope > .card-bullet-list'));
        toggleOrSelectStructural(nid, bid, isCtr ? 'container' : 'block', true);
      }
    }
  });
}


// ---------- 3. Dynamic Live Magnetic Snap-Drag (ZERO Dashed Boxes) + Sibling Prefix & Cap Editing ----------
let attachmentDrag = null;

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
  const snapKind = typeof resolveHeaderSnapKind === 'function' ? resolveHeaderSnapKind(st) : st.headerStyle;
  const configs = kind === 'badge'
    ? BADGE_SNAP_CONFIGS
    : (HEADER_SNAP_CONFIGS[snapKind] || HEADER_SNAP_CONFIGS.bar);
  const liveEl = (kind === 'header' && snapKind === 'banner')
    ? (att.closest('.node-head.is-banner-head') || att)
    : att;
  const origBadgeBaseClass = ['card-badge-corner', 'card-badge-circle', 'card-badge-pill'].find(c => att.classList.contains(c)) || 'card-badge-corner';

  attachmentDrag = {
    kind,
    headerStyle: snapKind,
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
let ccDividerDrag = null;
let mediaResizeDrag = null;
let ctrResizeDrag = null;

function syncLiveCCDividerDOM(ctrId) {
  syncLiveResizeDOM(ctrId);
  $$('#nodes .node.is-canvas-container').forEach(ctrEl => {
    const cid = ctrEl.dataset.id;
    const pos = positions[cid];
    if (!pos) return;
    if (pos.gridMeta && Array.isArray(pos.gridMeta.bands)) {
      const gap = pos.gridMeta.gap || 12;
      const colBands = pos.gridMeta.bands.filter(b => b.kind === 'cols');
      ctrEl.querySelectorAll('.cc-row-divider[data-row-layout="grid"], .cc-grid-guide[data-band-idx]').forEach(dEl => {
        const b = colBands.find(cb => Number(cb.colBandIdx) === Number(dEl.dataset.bandIdx));
        const c = Number(dEl.dataset.colIdx !== undefined ? dEl.dataset.colIdx : dEl.dataset.ccGuide);
        if (b && Array.isArray(b.colWidths) && Array.isArray(b.colXs) && c >= 0 && c < b.colCount - 1) {
          const x = Math.round(b.colXs[c] + b.colWidths[c] + gap / 2);
          dEl.style.left = `${x}px`;
          dEl.style.top = `${Math.round(b.topY)}px`;
          dEl.style.height = `${Math.max(0, Math.round(b.bottomY - b.topY))}px`;
        }
      });
      if (ctrEl.classList.contains('is-page-root')) {
        const divGap = pos.gridMeta.gap || 22;
        ctrEl.querySelectorAll('.page-choreo-divider').forEach(divEl => {
          const bi = Number(divEl.dataset.choreoDivWrap);
          const b = pos.gridMeta.bands[bi];
          if (b) {
            const bTop = b.topY !== undefined ? b.topY : (b.oy || 0);
            divEl.style.top = `${Math.max(8, Math.round(bTop - divGap / 2))}px`;
          }
        });
      }
    } else if (Array.isArray(pos.rowDividers)) {
      ctrEl.querySelectorAll('.cc-row-divider[data-row-layout]').forEach(dEl => {
        const d = pos.rowDividers.find(rd => rd.colIdx === Number(dEl.dataset.colIdx));
        if (d) {
          dEl.style.left = `${d.x}px`;
          dEl.style.top = `${Math.round(d.topY)}px`;
          dEl.style.height = `${Math.max(24, Math.round(d.height))}px`;
        }
      });
      if (Array.isArray(pos.splitLines)) {
        const lines = ctrEl.querySelectorAll('.cc-split-line');
        lines.forEach((lEl, i) => {
          if (pos.splitLines[i] !== undefined) lEl.style.left = `${pos.splitLines[i]}px`;
        });
      }
    }
  });
  renderedPositions = structuredClone(positions);
}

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
    isVinylSleeveClick: Boolean(opts.isVinylSleeveClick),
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
  if (!body || x<bounds.left-12 || x>bounds.right+12 || y<bounds.top-12 || y>bounds.bottom+12) return null;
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

function resetInnerBlockExtractPreview(st) {
  if (!st || !st.extractActive) return;
  st.extractActive = false;
  st.extractPreviewKey = null;
  st.extractTarget = null;
  st.freeformPreviewKey = null;
  st.freeformPreviewTarget = null;
  st.prevCreatedIds = null;
  if (st.originalNodes) {
    nodes = structuredClone(st.originalNodes);
    measuredHeights = { ...(st.initialMeasuredHeights || {}) };
    layout();
    snapFreeformNodesImmediate({ liftedSet: new Set() });
  }
  syncFreeformDropSlot(st, null, false);
  clearFreeformColHint(st);
}

function updateInnerBlockExtractPreview(st, clientX, clientY) {
  clearProjection(st);
  st.dropTargetKey = st.dropMode = null;
  if (typeof extractCardBlockDraft !== 'function' || typeof findFreeformContainerAt !== 'function') return false;
  if (!st.originalNodes) {
    st.originalNodes = structuredClone(nodes);
    st.initialPositions = structuredClone(positions);
    st.initialMeasuredHeights = { ...measuredHeights };
  }
  const world = screenToWorld(clientX, clientY);
  const hitCtr = findFreeformContainerAt(world.x, world.y, new Set(), st.initialPositions);
  if (!hitCtr) {
    resetInnerBlockExtractPreview(st);
    return false;
  }
  const origHitCtr = node(hitCtr.id, st.originalNodes) || hitCtr;
  const cfg = origHitCtr.container || normalizeCanvasContainerConfig({});
  const dragProxy = {
    id: st.blockKey,
    topDragIds: st.prevCreatedIds && st.prevCreatedIds.length ? [st.prevCreatedIds[0]] : [st.blockKey],
    liftedSet: new Set(st.prevCreatedIds || []),
    liftedIds: st.prevCreatedIds || [],
    originalNodes: st.originalNodes,
    initialPositions: st.initialPositions,
    grabOffsetY: st.grabOffsetY || 12,
    cardHeight: st.blockEl?.offsetHeight || 28,
    freeformPreviewTarget: st.freeformPreviewTarget,
    freeformPreviewKey: st.extractPreviewKey
  };

  let previewKey = '';
  let nextTarget = null;
  if (cfg.layout === 'free') {
    const worldX = Math.round(world.x - (st.grabOffsetX || 0) / Math.max(0.1, pan.scale || 1));
    const worldY = Math.round(world.y - (st.grabOffsetY || 0) / Math.max(0.1, pan.scale || 1));
    previewKey = `extract:free:${hitCtr.id}`;
    nextTarget = { kind: 'free', containerId: hitCtr.id, insertIndex: -1, gridTarget: null, freeCoordsMap: { __extracted__: { x: worldX, y: worldY } } };
  } else if (cfg.layout === 'grid') {
    const gridTarget = computeGridDropTarget(origHitCtr, world.x, world.y, dragProxy);
    previewKey = `extract:grid:${hitCtr.id}:${gridTarget.gridSpan || 1}:${gridTarget.gridCol}:${gridTarget.insertSibIdx}:${gridTarget.makePartnerCol ? (gridTarget.makePartnerCol.id + '_' + gridTarget.makePartnerCol.col) : ''}`;
    nextTarget = { kind: 'grid', containerId: hitCtr.id, insertIndex: -1, gridTarget, freeCoordsMap: null };
  } else {
    const sideTarget = cfg.layout === 'column'
      ? computeColumnSideDropTarget(origHitCtr, world.x, world.y, dragProxy)
      : null;
    if (sideTarget) {
      previewKey = `extract:colside:${hitCtr.id}:${sideTarget.sidePartnerId}:${sideTarget.gridCol}`;
      nextTarget = { kind: 'grid', containerId: hitCtr.id, insertIndex: -1, gridTarget: sideTarget, freeCoordsMap: null };
    } else {
      const insertIndex = computeContainerInsertIndex(origHitCtr, world.x, world.y, dragProxy);
      previewKey = `extract:ctr:${hitCtr.id}:${insertIndex}`;
      nextTarget = { kind: 'structured', containerId: hitCtr.id, insertIndex, gridTarget: null, freeCoordsMap: null };
    }
  }

  if (previewKey === st.extractPreviewKey && st.extractActive) {
    if (cfg.layout === 'free' && st.prevCreatedIds?.[0] && positions[st.prevCreatedIds[0]]) {
      const worldX = Math.round(world.x - (st.grabOffsetX || 0) / Math.max(0.1, pan.scale || 1));
      const worldY = Math.round(world.y - (st.grabOffsetY || 0) / Math.max(0.1, pan.scale || 1));
      nextTarget.freeCoordsMap = { __extracted__: { x: worldX, y: worldY } };
      st.extractTarget = nextTarget;
    }
    return true;
  }

  const draftRes = extractCardBlockDraft(
    structuredClone(st.originalNodes),
    st.nodeId,
    st.blockKey,
    nextTarget.containerId,
    nextTarget.insertIndex,
    null,
    nextTarget.gridTarget
  );
  if (!draftRes || !draftRes.nodes || !draftRes.primaryCreatedId) {
    resetInnerBlockExtractPreview(st);
    return false;
  }

  st.extractActive = true;
  st.extractPreviewKey = previewKey;
  st.extractTarget = nextTarget;
  st.prevCreatedIds = draftRes.createdIds;
  st.topDragIds = [draftRes.primaryCreatedId];
  st.liftedSet = new Set([st.nodeId]);
  st.liftedIds = [st.nodeId];
  st.freeformPreviewTarget = { ...nextTarget };
  st.freeformPreviewKey = previewKey;

  measuredHeights = { ...(st.initialMeasuredHeights || {}) };
  nodes = draftRes.nodes;
  layout();
  snapFreeformNodesImmediate({ liftedSet: new Set() });
  syncFreeformDropSlot(st, hitCtr.id, cfg.layout !== 'free');
  return true;
}

function updateInnerBlockReorder(st, clientX, clientY) {
  if (!st || !st.active) return;
  if(st.ghost) st.ghost.style.transform=pickupTransform(st,clientX,clientY);
  trackSteering(st,clientX,clientY);

  const dest=st.cardEl.isConnected ? hitTestCardAtClient(clientX,clientY) : null;
  if (st.cardEl.isConnected && dest!==st.destination) {
    clearProjection(st);
    st.destination=dest;
    st.dropTargetKey=st.dropMode=null;
  }
  if (!dest) {
    updateInnerBlockExtractPreview(st, clientX, clientY);
    return;
  }
  resetInnerBlockExtractPreview(st);
  const body=dest===st.cardEl ? st.bodyEl : dest.querySelector('.node-body');
  if (!body) return;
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
  if(!cancel && st.active && !st.extractTarget) settlePlacement(st);
  clearProjection(st);
  syncFreeformDropSlot(st, null, false);
  clearFreeformColHint(st);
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
      return;
    }
    // Simple click without dragging on a container, list, media, or stationery widget -> select it structurally
    if (!cancel && !st.isVinylSleeveClick && st.nodeId && st.blockKey && st.blockKey !== 'head' && st.blockKey !== 'widget' && typeof selectStructuralTarget === 'function') {
      const target = node(st.nodeId);
      const blkObj = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === st.blockKey) : null;
      const isCtr = Boolean(blkObj && blkObj.kind === 'container' && !blkObj.textBox);
      selectStructuralTarget(st.nodeId, [st.blockKey], isCtr ? 'container' : 'block');
    }
    return;
  }
  consumeDragClick();
  const extractTarget = st.extractTarget;
  const origNodesSnapshot = st.originalNodes;
  if (origNodesSnapshot && (cancel || !extractTarget)) {
    nodes = structuredClone(origNodesSnapshot);
    measuredHeights = { ...(st.initialMeasuredHeights || {}) };
    layout();
  }
  if (!cancel && extractTarget && origNodesSnapshot && typeof extractCardBlockDraft === 'function') {
    nodes = structuredClone(origNodesSnapshot);
    measuredHeights = { ...(st.initialMeasuredHeights || {}) };
    pushHistory();
    const t = extractTarget;
    const committed = extractCardBlockDraft(
      structuredClone(origNodesSnapshot),
      st.nodeId,
      st.blockKey,
      t.containerId,
      t.insertIndex,
      t.freeCoordsMap,
      t.gridTarget
    );
    if (committed && committed.nodes) {
      nodes = committed.nodes;
      if (t.kind === 'free' && t.freeCoordsMap?.__extracted__ && committed.primaryCreatedId) {
        const pn = node(committed.primaryCreatedId);
        if (pn) {
          pn.x = t.freeCoordsMap.__extracted__.x;
          pn.y = t.freeCoordsMap.__extracted__.y;
        }
      }
      delete measuredHeights[st.nodeId];
      if (committed.primaryCreatedId) setSelection(committed.createdIds || [committed.primaryCreatedId], committed.primaryCreatedId);
      layout();
      persist();
      render();
    } else {
      render();
    }
    st.ghost?.remove();
    return;
  }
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
function triggerCardImageUpload(nodeId, blockId, field = 'src', opts = {}) {
  if (!opts.directDevice && typeof window.openMediaPickerSession === 'function') {
    window.openMediaPickerSession({
      targetKind: 'card-image',
      nodeId,
      blockId,
      field,
      mediaType: 'image',
      accept: 'image/*',
      multiple: false,
      title: field === 'coverSrc' ? 'Choose Cover Art' : 'Choose Image',
      onDeviceUpload: () => triggerCardImageUpload(nodeId, blockId, field, { directDevice: true })
    });
    return;
  }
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
          if (clean) {
            updateCardCustomBlock(info.nodeId, info.blockId, { [info.field || 'src']: clean });
            toast('Image attached', {
              actionLabel: 'Save to Library',
              onAction: () => {
                if (typeof window.saveUploadedFileToLibrary === 'function') {
                  window.saveUploadedFileToLibrary(file);
                }
              }
            });
          }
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

function isLikelyVideoUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^(?:data:video\/|blob:)/i.test(s)) return true;
  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(s)) return true;
  return /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/|vimeo\.com\/)/i.test(s);
}

function isLikelyAudioUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^data:audio\//i.test(s)) return true;
  return /\.(mp3|wav|ogg|m4a|aac|flac|opus)(\?.*)?$/i.test(s);
}

function isLikelyPdfUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^data:application\/pdf/i.test(s)) return true;
  return /\.pdf(\?.*|#.*)?$/i.test(s);
}

function isLikelyImageUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^data:image\//i.test(s)) return true;
  return /\.(png|jpe?g|gif|webp|avif|svg|bmp)(\?.*|#.*)?$/i.test(s);
}

function _applyCanvasMediaPatch(patch, opts = {}) {
  if (opts.targetNodeId) {
    return updateCanvasMedia(opts.targetNodeId, patch);
  }
  if (Number.isFinite(opts.worldX) && Number.isFinite(opts.worldY)) {
    return Boolean(addFreeformMedia(patch, opts.worldX, opts.worldY, opts));
  }
  return Boolean(addFreeformMediaAtCenter(patch, opts));
}

function insertCanvasMediaFromUrl(rawUrl, opts = {}) {
  const raw = String(rawUrl || '').trim();
  if (!raw) return false;
  const targetNode = opts.targetNodeId ? node(opts.targetNodeId) : null;
  const preferredType = targetNode?.media?.mediaType || opts.preferredType || '';

  if (preferredType === 'gallery' && targetNode && typeof addImagesToCanvasGallery === 'function') {
    const candidates = raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
    const valid = candidates.map(u => sanitizeImageSrc(u)).filter(Boolean);
    if (valid.length) {
      addImagesToCanvasGallery(targetNode.id, valid.map(src => ({ src })));
      return true;
    }
    toast('Paste a valid image URL to add to gallery');
    return false;
  }
  if (preferredType === 'embed' && /^https?:\/\//i.test(raw)) {
    return _applyCanvasMediaPatch({ mediaType: 'embed', url: raw, embedUrl: raw, src: '', isDirectVideo: false }, opts);
  }
  if (isLikelyVideoUrl(raw)) {
    const parsed = parseVideoEmbedUrl(raw);
    if (!parsed) {
      toast('Paste a valid YouTube, Vimeo, or MP4 video link');
      return false;
    }
    return _applyCanvasMediaPatch({ mediaType: 'video', url: raw, embedUrl: parsed.embedUrl, isDirectVideo: parsed.isDirectVideo, src: '' }, opts);
  }
  if (isLikelyAudioUrl(raw) || preferredType === 'audio') {
    const cleanAudio = typeof sanitizeAudioSrc === 'function' ? sanitizeAudioSrc(raw) : raw;
    if (cleanAudio) {
      const label = raw.split('/').pop()?.split('?')[0] || 'Audio track';
      return _applyCanvasMediaPatch({ mediaType: 'audio', src: cleanAudio, url: raw, title: decodeURIComponent(label).slice(0, 80), embedUrl: '', isDirectVideo: false }, opts);
    }
  }
  if (isLikelyPdfUrl(raw) || preferredType === 'pdf') {
    const cleanDoc = typeof sanitizeDocumentUrl === 'function' ? sanitizeDocumentUrl(raw) : raw;
    if (cleanDoc) {
      const label = raw.split('/').pop()?.split('?')[0] || 'PDF Document';
      return _applyCanvasMediaPatch({ mediaType: 'pdf', src: cleanDoc, url: raw, embedUrl: cleanDoc, title: decodeURIComponent(label).slice(0, 80), isDirectVideo: false }, opts);
    }
  }
  if (isLikelyImageUrl(raw) || preferredType === 'image') {
    const cleanImg = sanitizeImageSrc(raw);
    if (cleanImg) {
      return _applyCanvasMediaPatch({ mediaType: 'image', src: cleanImg, url: raw, embedUrl: '', isDirectVideo: false }, opts);
    }
  }
  if (/^https?:\/\//i.test(raw)) {
    const label = raw.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 64);
    return _applyCanvasMediaPatch({ mediaType: 'embed', url: raw, embedUrl: raw, title: label, src: '', isDirectVideo: false }, opts);
  }
  const fallbackImg = sanitizeImageSrc(raw);
  if (fallbackImg) {
    return _applyCanvasMediaPatch({ mediaType: 'image', src: fallbackImg, url: raw, embedUrl: '', isDirectVideo: false }, opts);
  }
  toast('Paste a valid image, video, audio, PDF, or web URL');
  return false;
}

function addImageFilesToGalleryNode(nodeId, fileList) {
  const mn = node(nodeId);
  const files = Array.from(fileList || []).filter(f => f && String(f.type || '').toLowerCase().startsWith('image/'));
  if (!mn || !files.length || typeof addImagesToCanvasGallery !== 'function') return false;
  Promise.all(files.map(file => new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') { resolve(null); return; }
      const clean = sanitizeImageSrc(reader.result);
      resolve(clean ? { src: clean } : null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  }))).then(entries => {
    const valid = entries.filter(Boolean);
    if (valid.length) addImagesToCanvasGallery(nodeId, valid);
  });
  return true;
}

function applyUploadedFileToCanvasMedia(file, opts = {}) {
  if (!file) return false;
  const ftype = String(file.type || '').toLowerCase();
  const fname = String(file.name || '').toLowerCase();
  if (ftype.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const clean = sanitizeImageSrc(reader.result);
      if (!clean) return;
      const isPng = ftype === 'image/png' || (typeof isPngImageSrc === 'function' && isPngImageSrc(clean));
      _applyCanvasMediaPatch({
        mediaType: 'image',
        src: clean,
        url: '',
        embedUrl: '',
        isDirectVideo: false,
        ...(isPng ? { fit: 'contain' } : {})
      }, opts);
    };
    reader.readAsDataURL(file);
    return true;
  }
  if (ftype.startsWith('video/')) {
    const MAX_PERSIST_BYTES = 7 * 1024 * 1024;
    if (file.size <= MAX_PERSIST_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        _applyCanvasMediaPatch({ mediaType: 'video', embedUrl: reader.result, isDirectVideo: true, url: '', src: '' }, opts);
      };
      reader.readAsDataURL(file);
    } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blobUrl = URL.createObjectURL(file);
      _applyCanvasMediaPatch({ mediaType: 'video', embedUrl: blobUrl, isDirectVideo: true, url: '', src: '' }, opts);
      toast('Large local video loaded for this session');
    }
    return true;
  }
  if (ftype.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(fname)) {
    const MAX_PERSIST_BYTES = 7 * 1024 * 1024;
    const title = (file.name || 'Audio track').replace(/\.[^.]+$/, '').slice(0, 80);
    if (file.size <= MAX_PERSIST_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        _applyCanvasMediaPatch({ mediaType: 'audio', src: reader.result, title, url: '', embedUrl: '', isDirectVideo: false }, opts);
      };
      reader.readAsDataURL(file);
    } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blobUrl = URL.createObjectURL(file);
      _applyCanvasMediaPatch({ mediaType: 'audio', src: blobUrl, title, url: '', embedUrl: '', isDirectVideo: false }, opts);
      toast('Large local audio loaded for this session');
    }
    return true;
  }
  if (ftype === 'application/pdf' || /\.pdf$/i.test(fname)) {
    const MAX_PERSIST_BYTES = 7 * 1024 * 1024;
    const title = (file.name || 'PDF Document').slice(0, 80);
    if (file.size <= MAX_PERSIST_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        _applyCanvasMediaPatch({ mediaType: 'pdf', src: reader.result, embedUrl: reader.result, title, url: '', isDirectVideo: false }, opts);
      };
      reader.readAsDataURL(file);
    } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blobUrl = URL.createObjectURL(file);
      _applyCanvasMediaPatch({ mediaType: 'pdf', src: blobUrl, embedUrl: blobUrl, title, url: '', isDirectVideo: false }, opts);
      toast('Large local PDF loaded for this session');
    }
    return true;
  }
  return false;
}

function triggerDirectMediaUpload(opts = {}) {
  const targetNode = opts.targetNodeId ? node(opts.targetNodeId) : null;
  if (opts.targetNodeId && targetNode && !opts.directDevice && typeof window.openMediaPickerSession === 'function') {
    const mType = targetNode.media?.mediaType || 'image';
    const titleMap = {
      image: 'Choose Photo',
      gallery: 'Add Photos to Gallery',
      audio: 'Choose Audio',
      video: 'Choose Video',
      pdf: 'Choose PDF'
    };
    window.openMediaPickerSession({
      targetKind: mType === 'gallery' ? 'gallery' : 'canvas-media',
      nodeId: opts.targetNodeId,
      mediaType: mType,
      accept: opts.accept || (mType === 'video' ? 'video/*' : (mType === 'audio' ? 'audio/*,.mp3,.wav,.ogg,.m4a' : (mType === 'pdf' ? 'application/pdf,.pdf' : 'image/*'))),
      multiple: Boolean(opts.multiple || mType === 'gallery' || mType === 'image'),
      title: titleMap[mType] || 'Choose Media',
      onDeviceUpload: () => triggerDirectMediaUpload({ ...opts, directDevice: true })
    });
    return;
  }
  const allowMultiOnTarget = Boolean(opts.multiple || (targetNode && (targetNode.media?.mediaType === 'gallery' || targetNode.media?.mediaType === 'image')));
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = opts.accept || 'image/*,video/*,audio/*,application/pdf,.pdf';
  inp.multiple = !opts.targetNodeId || allowMultiOnTarget;
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', () => {
    const files = Array.from(inp.files || []).filter(f => {
      const t = String(f.type || '').toLowerCase();
      const nm = String(f.name || '').toLowerCase();
      return t.startsWith('image/') || t.startsWith('video/') || t.startsWith('audio/') || t === 'application/pdf' || /\.(pdf|mp3|wav|ogg|m4a|aac|flac)$/i.test(nm);
    });
    if (opts.targetNodeId && files.length) {
      const imgFiles = files.filter(f => String(f.type || '').toLowerCase().startsWith('image/'));
      if (targetNode && (targetNode.media?.mediaType === 'gallery' || (targetNode.media?.mediaType === 'image' && imgFiles.length > 1))) {
        addImageFilesToGalleryNode(opts.targetNodeId, imgFiles);
      } else {
        applyUploadedFileToCanvasMedia(files[0], { targetNodeId: opts.targetNodeId });
      }
      if (typeof window.saveUploadedFilesToLibrary === 'function') {
        const picked = files.slice();
        toast(picked.length === 1 ? 'Media attached' : `Attached ${picked.length} files`, {
          actionLabel: 'Save to Library',
          onAction: () => window.saveUploadedFilesToLibrary(picked)
        });
      }
    } else {
      files.forEach((file, idx) => {
        const nextOpts = { ...opts };
        if (Number.isFinite(nextOpts.worldX)) nextOpts.worldX += idx * 24;
        if (Number.isFinite(nextOpts.worldY)) nextOpts.worldY += idx * 24;
        applyUploadedFileToCanvasMedia(file, nextOpts);
      });
    }
    inp.remove();
  });
  inp.click();
}

// Re-measure cards and containers once late-loading images resolve so heights never clip or overlap
let _imgLoadReflowTimer = null;
$('#nodes').addEventListener('load', e => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG') return;
  const nodeEl = img.closest('.node');
  if (!nodeEl || !nodeEl.dataset.id) return;
  delete measuredHeights[nodeEl.dataset.id];
  if (_imgLoadReflowTimer) return;
  _imgLoadReflowTimer = setTimeout(() => {
    _imgLoadReflowTimer = null;
    if (typeof layout === 'function' && typeof syncMeasuredDOMLayout === 'function') {
      layout();
      syncMeasuredDOMLayout();
    }
  }, 60);
}, true);

$('#nodes').addEventListener('click', e => {
  const cmActBtn = e.target.closest('[data-cm-act]');
  if (cmActBtn) {
    if (cmActBtn.dataset.cmAct === 'pick' && e.target.closest('[data-stop-cm-pick]')) return;
    e.stopPropagation();
    const act = cmActBtn.dataset.cmAct;
    const nodeId = cmActBtn.dataset.cmNode;
    const mn = node(nodeId);
    if (!mn || !isCanvasMedia(mn)) return;
    setSelection([mn.id], mn.id);
    if (act === 'pick') {
      const mType = mn.media?.mediaType;
      const accept = mType === 'video' ? 'video/*,image/*'
        : (mType === 'audio' ? 'audio/*,.mp3,.wav,.ogg,.m4a'
          : (mType === 'pdf' ? 'application/pdf,.pdf'
            : (mType === 'gallery' ? 'image/*'
              : 'image/*,video/*,audio/*,application/pdf,.pdf')));
      triggerDirectMediaUpload({ targetNodeId: mn.id, accept, multiple: mType === 'gallery' || mType === 'image' });
    } else if (act === 'url') {
      const inp = cmActBtn.closest('.is-canvas-media')?.querySelector(`[data-cm-url-input="${mn.id}"]`);
      const raw = inp ? inp.value.trim() : '';
      if (!raw) {
        toast('Paste a media, PDF, or web link');
        return;
      }
      insertCanvasMediaFromUrl(raw, { targetNodeId: mn.id });
    } else if (act === 'clear') {
      const mType = mn.media?.mediaType;
      updateCanvasMedia(mn.id, (mType === 'video' || mType === 'embed') ? { embedUrl: '', isDirectVideo: false, url: '' } : { src: '', url: '', embedUrl: '', items: [] });
    } else if (act === 'remove') {
      deleteNode(mn.id);
    }
    return;
  }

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

function readDroppedVideoToBlock(file, nodeId, blockId) {
  if (!file || !file.type || !file.type.startsWith('video/')) {
    toast('Drop a video file (MP4, WebM, OGG, or MOV)');
    return;
  }
  const MAX_PERSIST_BYTES = 7 * 1024 * 1024;
  if (file.size <= MAX_PERSIST_BYTES) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCardCustomBlock(nodeId, blockId, { url: '', embedUrl: reader.result, isDirectVideo: true });
      }
    };
    reader.readAsDataURL(file);
  } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blobUrl = URL.createObjectURL(file);
    updateCardCustomBlock(nodeId, blockId, { url: '', embedUrl: blobUrl, isDirectVideo: true });
    toast('Large local video loaded for this session');
  }
}

function isAudioFileObj(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('audio/')) return true;
  return /\.(mp3|wav|ogg|m4a|aac|flac|opus|weba)$/i.test(file.name || '');
}

const audioPlayerRegistry = new Map();
let openAudioSourceBlockId = null;
let audioLayoutEditNodeId = null;
let audioCompDrag = null;
let hiddenAudioFileInput = null;
let pendingAudioTarget = null;
let audioSeekDrag = null;

/* Vinyl Mixer State, Web Audio Analyser, Transition Sound & Shared Physics Loop */
const vinylZoomedSet = new Set();
const vinylDiscStates = new Map();
let vinylRafId = 0;
let vinylLastNow = 0;
let vinylSpacePendingNodeId = null;
let vinylTransitionAudioCtx = null;
const VINYL_SPIN_MAX = 0.4375;
const VINYL_BURST_DURATION = 620;
const VINYL_FFT_SIZE = 256;
const VINYL_BAND_RANGES = [
  [0, 1], [1, 3], [3, 6], [6, 10], [10, 16],
  [16, 24], [24, 36], [36, 52], [52, 74], [74, 100]
];

function isVinylDiscZoomed(audioId) {
  return Boolean(audioId && vinylZoomedSet.has(audioId));
}

function getVinylDiscState(audioId) {
  if (!audioId) return null;
  let st = vinylDiscStates.get(audioId);
  if (!st) {
    st = {
      rot: 0,
      vel: 0,
      burstFrom: 0,
      burstStart: 0,
      burstActive: false,
      pendingBurst: false,
      lastBurstOffset: 0,
      time: 50,
      shuffleOrder: null
    };
    vinylDiscStates.set(audioId, st);
  }
  return st;
}

function getVinylDiscAngle(audioId) {
  const st = vinylDiscStates.get(audioId);
  return st ? (st.rot + (st.lastBurstOffset || 0)) : 0;
}

function getSelectedVinylAudioNode() {
  if (typeof editingNodeId !== 'undefined' && editingNodeId) return null;
  if (typeof editingNoteId !== 'undefined' && editingNoteId) return null;
  if (typeof editingMediaCaptionId !== 'undefined' && editingMediaCaptionId) return null;
  if (typeof selectedStructTarget !== 'undefined' && selectedStructTarget) return null;
  if ($('#studio-home')?.classList.contains('open')) return null;
  if ($('#preview-view')?.classList.contains('open')) return null;
  if ($('#search-modal')?.classList.contains('open')) return null;
  if ($('#help-modal')?.classList.contains('open')) return null;
  if ($('.dd-panel.open')) return null;
  if (document.querySelector('.is-audio-edit-layout')) return null;
  const selIds = typeof activeSelectedIds === 'function' ? activeSelectedIds() : [];
  if (selIds.length !== 1) return null;
  const sel = node(selIds[0]);
  if (!sel || typeof isCanvasAudio !== 'function' || !isCanvasAudio(sel)) return null;
  const effNav = (sel.media?.navEnabled === false) ? 'none' : (sel.media?.navigator || 'bar');
  return (effNav === 'vinyl' || effNav === 'vinyl-sleeve') ? sel : null;
}

function buildVinylShuffleOrder(pinIdx, count) {
  const rest = Array.from({ length: count }, (_, i) => i).filter(i => i !== pinIdx);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [pinIdx, ...rest];
}

function connectVinylAudioAnalyser(entry) {
  if (!entry || !entry.audio || entry.analyserConnected || entry.analyserFailed) return;
  const found = findAudioBlockEntry(entry.id || entry.nodeId);
  if (!found || (found.blk?.navigator || 'bar') !== 'vinyl') return;
  const srcStr = entry.src || entry.audio.currentSrc || entry.audio.src || '';
  const isSafeForWebAudio = /^(data:|blob:|\/)/i.test(srcStr) ||
    (typeof location !== 'undefined' && srcStr.startsWith(location.origin)) ||
    entry.audio.crossOrigin === 'anonymous';
  if (!isSafeForWebAudio) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = VINYL_FFT_SIZE;
    analyser.smoothingTimeConstant = 0.8;
    const source = ctx.createMediaElementSource(entry.audio);
    source.connect(analyser);
    analyser.connect(ctx.destination);
    entry.audioCtx = ctx;
    entry.analyser = analyser;
    entry.freqData = new Uint8Array(analyser.frequencyBinCount);
    entry.analyserConnected = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    entry.analyserFailed = true;
  }
}

function getVinylFrequencyData(audioId) {
  const entry = audioPlayerRegistry.get(audioId);
  if (!entry || !entry.analyser || !entry.freqData) return null;
  if (entry.audioCtx && entry.audioCtx.state === 'suspended') {
    entry.audioCtx.resume().catch(() => {});
  }
  try {
    entry.analyser.getByteFrequencyData(entry.freqData);
    return entry.freqData;
  } catch {
    return null;
  }
}

function getVinylBandEnergy(audioId, startBin, endBin) {
  const data = getVinylFrequencyData(audioId);
  if (!data) return 0.5;
  const count = endBin - startBin;
  if (count <= 0) return 0;
  let sum = 0;
  for (let i = startBin; i < endBin && i < data.length; i++) sum += data[i];
  return sum / count / 255;
}

function playVinylTransitionChime(bassEnergy = 0.5) {
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!vinylTransitionAudioCtx) vinylTransitionAudioCtx = new Ctor();
    const ctx = vinylTransitionAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startFreq = 440 + Math.max(0, Math.min(1, Number(bassEnergy) || 0.5)) * 440;
    const endFreq = startFreq * (2 / 3);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {
    /* Web Audio unavailable */
  }
}

function stepVinylScalesDOM(audioId, playerEl, playing, dt, st) {
  const svg = playerEl.querySelector(`[data-vinyl-scales="${CSS.escape(audioId)}"]`);
  if (!svg) return;
  if (playing) st.time += dt / 1000;
  const time = st.time;
  const freqData = playing ? getVinylFrequencyData(audioId) : null;
  const cols = svg.querySelectorAll('g[data-vinyl-col]');
  for (let c = 0; c < cols.length; c++) {
    let energy = 1.0;
    if (freqData) {
      const [binStart, binEnd] = VINYL_BAND_RANGES[c] || [0, 1];
      let sum = 0;
      for (let b = binStart; b < binEnd; b++) sum += freqData[b] ?? 0;
      energy = Math.sqrt(sum / Math.max(1, binEnd - binStart) / 255);
    }
    const bobGain = freqData ? 0.4 + energy : 1;
    const scaleGain = freqData ? 0.5 + energy : 1;
    const colEl = cols[c];
    const ay = (typeof vinylScalesPartAY === 'function' ? vinylScalesPartAY(time, c) : 0) * bobGain;
    colEl.style.transform = `translate(${c * 10}px, ${ay.toFixed(2)}px)`;
    const circles = colEl.querySelectorAll('circle[data-vinyl-dot]');
    for (let r = 0; r < circles.length; r++) {
      const [ty, s] = typeof vinylScalesPartB === 'function' ? vinylScalesPartB(time, c, r) : [0, 0.5];
      circles[r].style.transform = `translateY(${ty.toFixed(2)}px) scale(${(s * scaleGain).toFixed(3)})`;
    }
  }
}

function stepVinylFrame(now) {
  vinylRafId = 0;
  const dt = vinylLastNow ? Math.min(64, Math.max(0, now - vinylLastNow)) : 16;
  vinylLastNow = now;
  const playerEls = document.querySelectorAll('.cm-vinyl-player[data-vinyl-player]');
  let anyActive = false;
  playerEls.forEach(playerEl => {
    const aid = playerEl.dataset.vinylPlayer;
    if (!aid) return;
    const playing = isAudioBlockPlaying(aid);
    const zoomed = isVinylDiscZoomed(aid);
    const st = getVinylDiscState(aid);
    if (!st) return;

    if (playing) {
      st.vel += (VINYL_SPIN_MAX - st.vel) * 0.2;
    } else {
      st.vel *= 0.96;
      if (st.vel < 0.001) st.vel = 0;
    }

    let settledZoom = true;
    if (zoomed) {
      const target = Math.round(st.rot / 360) * 360;
      const nx = st.rot + (target - st.rot) * 0.08;
      if (Math.abs(target - nx) < 0.1) {
        st.rot = target;
      } else {
        st.rot = nx;
        settledZoom = false;
      }
    } else {
      st.rot += st.vel;
    }

    if (st.pendingBurst) {
      st.burstStart = now;
      st.pendingBurst = false;
      st.burstActive = true;
    }
    let b = 0;
    if (st.burstActive) {
      const t = (now - st.burstStart) / VINYL_BURST_DURATION;
      if (t >= 1) {
        st.burstActive = false;
      } else {
        b = st.burstFrom * (1 - (1 - Math.pow(1 - t, 3)));
      }
    }
    st.lastBurstOffset = b;

    const spinEl = playerEl.querySelector(`[data-vinyl-spin="${CSS.escape(aid)}"]`);
    if (spinEl) {
      spinEl.style.transform = `scale(1.01) rotate(${(st.rot + b).toFixed(3)}deg)`;
    }
    stepVinylScalesDOM(aid, playerEl, playing, dt, st);
    if (playing || st.vel > 0.001 || st.burstActive || (zoomed && !settledZoom)) {
      anyActive = true;
    }
  });
  if (anyActive && typeof requestAnimationFrame === 'function') {
    vinylRafId = requestAnimationFrame(stepVinylFrame);
  } else {
    vinylLastNow = 0;
  }
}

function ensureVinylRafRunning(forceSync = false) {
  if (typeof requestAnimationFrame !== 'function') return;
  const playerEls = document.querySelectorAll('.cm-vinyl-player[data-vinyl-player]');
  if (!playerEls.length) return;
  let shouldRun = forceSync;
  if (!shouldRun) {
    playerEls.forEach(playerEl => {
      const aid = playerEl.dataset.vinylPlayer;
      if (!aid) return;
      const st = vinylDiscStates.get(aid);
      const playing = isAudioBlockPlaying(aid);
      const zoomed = isVinylDiscZoomed(aid);
      const needsZoomEase = zoomed && (!st || Math.abs(Math.round(st.rot / 360) * 360 - st.rot) >= 0.1);
      if (playing || (st && (st.vel > 0.001 || st.burstActive || st.pendingBurst)) || needsZoomEase) {
        shouldRun = true;
      }
    });
  }
  if (shouldRun && !vinylRafId) {
    vinylRafId = requestAnimationFrame(stepVinylFrame);
  }
}

function triggerVinylTrackTransitionDOM(audioId, prevTrack, dir) {
  const playerEl = document.querySelector(`.cm-vinyl-player[data-vinyl-player="${CSS.escape(audioId)}"]`);
  if (!playerEl || !dir) return;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const spinEl = playerEl.querySelector(`[data-vinyl-spin="${CSS.escape(audioId)}"]`);
  if (spinEl && prevTrack) {
    const curCover = spinEl.querySelector('.cm-vinyl-cover');
    if (curCover) curCover.classList.add('cover-enter');
    let exitEl = null;
    if (prevTrack.coverSrc) {
      exitEl = document.createElement('img');
      exitEl.src = prevTrack.coverSrc;
      exitEl.alt = '';
      exitEl.draggable = false;
      exitEl.className = 'cm-vinyl-cover cover-exit';
    } else {
      exitEl = document.createElement('div');
      exitEl.className = 'cm-vinyl-cover is-default-vinyl cover-exit';
      exitEl.setAttribute('aria-hidden', 'true');
    }
    spinEl.insertBefore(exitEl, spinEl.firstChild);
    setTimeout(() => {
      exitEl?.remove();
      curCover?.classList.remove('cover-enter');
    }, 560);
  }

  const tiWrap = playerEl.querySelector(`[data-vinyl-track-info="${CSS.escape(audioId)}"]`);
  if (tiWrap && prevTrack) {
    const dx = dir > 0 ? 14 : -14;
    const newArtist = tiWrap.querySelector('.cm-vinyl-artist');
    const newTrack = tiWrap.querySelector('.cm-vinyl-track');
    if (newArtist) {
      newArtist.style.setProperty('--dx', `${dx}px`);
      newArtist.classList.add('ti-enter');
    }
    if (newTrack) {
      newTrack.style.setProperty('--dx', `${dx}px`);
      newTrack.classList.add('ti-enter');
    }
    const exitLayer = document.createElement('div');
    exitLayer.className = 'cm-vinyl-ti-layer ti-abs';
    const exitArtist = document.createElement('p');
    exitArtist.className = `cm-vinyl-artist ti-exit${prevTrack.artist ? '' : ' is-placeholder'}`;
    exitArtist.style.setProperty('--dx', `${-dx}px`);
    exitArtist.textContent = prevTrack.artist || 'Artist';
    const exitTrackRow = document.createElement('div');
    exitTrackRow.className = 'cm-vinyl-track-row';
    const exitTrack = document.createElement('h2');
    exitTrack.className = 'cm-vinyl-track ti-exit';
    exitTrack.style.setProperty('--dx', `${-dx}px`);
    exitTrack.textContent = prevTrack.title || 'Untitled Track';
    exitTrackRow.appendChild(exitTrack);
    exitLayer.appendChild(exitArtist);
    exitLayer.appendChild(exitTrackRow);
    tiWrap.appendChild(exitLayer);
    setTimeout(() => {
      exitLayer?.remove();
      newArtist?.classList.remove('ti-enter');
      newTrack?.classList.remove('ti-enter');
    }, 400);
  }
}

function findAudioBlockEntry(audioId) {
  if (!audioId) return null;
  const directNode = node(audioId);
  if (directNode && typeof isCanvasAudio === 'function' && isCanvasAudio(directNode)) {
    return { node: directNode, blk: directNode.media, id: directNode.id, isCanvasAudio: true };
  }
  for (const n of nodes) {
    if (!Array.isArray(n.blocks)) continue;
    const blk = n.blocks.find(b => b.id === audioId && b.kind === 'audio');
    if (blk) return { node: n, blk, id: blk.id, isCanvasAudio: false };
  }
  if (typeof findTableCellItemEntry === 'function') {
    const cellEntry = findTableCellItemEntry(audioId);
    if (cellEntry && cellEntry.item && cellEntry.item.kind === 'audio') {
      return { node: cellEntry.node, blk: cellEntry.item, id: cellEntry.item.id, isCanvasAudio: false, isTableCellItem: true, cellEntry };
    }
  }
  return null;
}

function patchAudioEntry(found, patch, opts = {}) {
  if (!found || !found.node) return false;
  if (found.isCanvasAudio) {
    return updateCanvasMedia(found.node.id, patch, opts);
  }
  if (found.isTableCellItem && typeof updateTableCellItem === 'function') {
    return updateTableCellItem(found.id, patch, opts);
  }
  return updateCardCustomBlock(found.node.id, found.id, patch);
}

function effectiveAudioSrc(blk) {
  if (!blk) return '';
  if (Array.isArray(blk.tracks) && blk.tracks.length) {
    const idx = Math.max(0, Math.min(blk.tracks.length - 1, Math.round(Number(blk.activeTrackIndex) || 0)));
    return (blk.tracks[idx] && blk.tracks[idx].src) || blk.src || '';
  }
  return blk.src || '';
}

function getOrCreateAudioState(audioId, blkOverride = null) {
  const bid = typeof audioId === 'string' ? audioId : (audioId && audioId.id);
  const blk = blkOverride || (typeof audioId === 'object' ? audioId : findAudioBlockEntry(bid)?.blk);
  if (!bid || !blk) return null;
  let entry = audioPlayerRegistry.get(bid);
  if (!entry) {
    const audio = typeof Audio === 'function' ? new Audio() : null;
    entry = { audio, src: '', playing: false, nodeId: '', id: bid };
    if (audio) {
      audio.preload = 'metadata';
      audio.addEventListener('loadedmetadata', () => {
        const found = findAudioBlockEntry(bid);
        if (found && Number.isFinite(audio.duration) && audio.duration > 0) {
          const roundedDur = Math.round(audio.duration * 10) / 10;
          found.blk.duration = roundedDur;
          if (Array.isArray(found.blk.tracks) && found.blk.tracks.length) {
            const idx = Math.max(0, Math.min(found.blk.tracks.length - 1, Math.round(Number(found.blk.activeTrackIndex) || 0)));
            if (found.blk.tracks[idx]) found.blk.tracks[idx].duration = roundedDur;
          }
          persist();
        }
        syncSingleAudioPlayerDOM(bid);
      });
      audio.addEventListener('timeupdate', () => {
        const found = findAudioBlockEntry(bid);
        if (found && !audioSeekDrag) {
          const trimStart = Math.max(0, Number(found.blk.trimStart) || 0);
          const fullDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (Number(found.blk.duration) || 0);
          const hasTrimEnd = found.blk.trimEnd !== null && found.blk.trimEnd !== undefined && Number(found.blk.trimEnd) > trimStart;
          const trimEnd = hasTrimEnd ? Math.min(fullDur || Number(found.blk.trimEnd), Number(found.blk.trimEnd)) : fullDur;
          const loopMode = found.blk.loopMode || (found.blk.repeat ? 'one' : 'off');
          if (hasTrimEnd && trimEnd > trimStart && audio.currentTime >= trimEnd - 0.05) {
            if (loopMode === 'one' || (loopMode === 'all' && !(found.blk.tracks && found.blk.tracks.length > 1))) {
              try { audio.currentTime = trimStart; } catch {}
              found.blk.currentTime = trimStart;
            } else {
              audio.pause();
              try { audio.currentTime = trimStart; } catch {}
              found.blk.currentTime = trimStart;
              entry.playing = false;
            }
          } else if (trimStart > 0 && audio.currentTime < trimStart - 0.05) {
            try { audio.currentTime = trimStart; } catch {}
            found.blk.currentTime = trimStart;
          } else {
            found.blk.currentTime = Math.round(audio.currentTime * 10) / 10;
          }
        }
        syncSingleAudioPlayerDOM(bid);
      });
      audio.addEventListener('play', () => {
        entry.playing = true;
        connectVinylAudioAnalyser(entry);
        syncSingleAudioPlayerDOM(bid);
        ensureVinylRafRunning();
      });
      audio.addEventListener('pause', () => {
        entry.playing = false;
        syncSingleAudioPlayerDOM(bid);
        ensureVinylRafRunning();
      });
      audio.addEventListener('ended', () => {
        const found = findAudioBlockEntry(bid);
        const trimStart = found ? Math.max(0, Number(found.blk.trimStart) || 0) : 0;
        const loopMode = found ? (found.blk.loopMode || (found.blk.repeat ? 'one' : 'off')) : 'off';
        if (found && loopMode === 'one') {
          audio.currentTime = trimStart;
          audio.play().catch(() => {});
          return;
        }
        entry.playing = false;
        if (found) {
          if (Array.isArray(found.blk.tracks) && found.blk.tracks.length > 1) {
            stepAudioTrack(found.node.id, found.id, 1, true, { fromEnded: true });
            return;
          }
          if (loopMode === 'all') {
            if (!found.isCanvasAudio) {
              const sibAudios = (found.node.blocks || []).filter(b => b.kind === 'audio' && b.src);
              if (sibAudios.length > 1) {
                stepAudioTrack(found.node.id, found.id, 1, true, { fromEnded: true });
                return;
              }
            }
            audio.currentTime = trimStart;
            audio.play().catch(() => {});
            return;
          }
          if (!found.isCanvasAudio) {
            const sibAudios = (found.node.blocks || []).filter(b => b.kind === 'audio' && b.src);
            if (sibAudios.length > 1) {
              stepAudioTrack(found.node.id, found.id, 1, true, { fromEnded: true });
              return;
            }
          }
          found.blk.currentTime = trimStart;
        }
        syncSingleAudioPlayerDOM(bid);
        ensureVinylRafRunning();
      });
      audio.addEventListener('error', () => {
        entry.playing = false;
        syncSingleAudioPlayerDOM(bid);
        ensureVinylRafRunning();
        if (entry.src) toast('Could not load audio source');
      });
    }
    audioPlayerRegistry.set(bid, entry);
  }
  const rawSrc = effectiveAudioSrc(blk);
  const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(rawSrc);
  const nextSrc = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(rawSrc, '') : rawSrc;
  entry.rawSrc = rawSrc;
  if (entry.audio && entry.src !== nextSrc) {
    entry.audio.pause();
    entry.playing = false;
    entry.src = nextSrc;
    entry.audio.src = nextSrc || '';
    if (nextSrc) entry.audio.load();
  }
  if (isIdb && !nextSrc && typeof hydrateMediaBlob === 'function' && typeof extractIdbBlobId === 'function') {
    const blobId = extractIdbBlobId(rawSrc);
    hydrateMediaBlob(blobId).then(blobUrl => {
      if (!blobUrl || entry.rawSrc !== rawSrc || !entry.audio) return;
      if (entry.src !== blobUrl) {
        entry.src = blobUrl;
        entry.audio.src = blobUrl;
        entry.audio.load();
      }
      if (entry._pendingPlay) {
        entry._pendingPlay = false;
        entry.audio.play().catch(() => {});
      }
    });
  }
  const effLoop = blk.loopMode ? blk.loopMode === 'one' : Boolean(blk.repeat);
  if (entry.audio) entry.audio.loop = effLoop;
  return entry;
}

function isAudioBlockPlaying(blockId) {
  const entry = audioPlayerRegistry.get(blockId);
  return Boolean(entry && entry.playing && entry.audio && !entry.audio.paused);
}

function getAudioBlockCurrentTime(blockId, fallback = 0) {
  const entry = audioPlayerRegistry.get(blockId);
  if (entry && entry.audio && entry.src && Number.isFinite(entry.audio.currentTime) && entry.audio.currentTime > 0) {
    return entry.audio.currentTime;
  }
  return Number.isFinite(Number(fallback)) ? Math.max(0, Number(fallback)) : 0;
}

function getAudioBlockDuration(blockId, fallback = 0) {
  const entry = audioPlayerRegistry.get(blockId);
  if (entry && entry.audio && entry.src && Number.isFinite(entry.audio.duration) && entry.audio.duration > 0) {
    return entry.audio.duration;
  }
  return Number.isFinite(Number(fallback)) ? Math.max(0, Number(fallback)) : 0;
}

function audioPlayIconSVG(isPlaying, isVinyl = false) {
  if (isVinyl) {
    return isPlaying
      ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 5h3.4v14H6zM14.6 5H18v14h-3.4z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7.5 5v14l11-7z"/></svg>';
  }
  return isPlaying
    ? '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4.6" y="3.6" width="2.5" height="8.8" rx="0.8"/><rect x="8.9" y="3.6" width="2.5" height="8.8" rx="0.8"/></svg>'
    : '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.4 3.6a.6.6 0 0 1 .9-.52l6.4 3.8a.6.6 0 0 1 0 1.04l-6.4 3.8a.6.6 0 0 1-.9-.52V3.6Z"/></svg>';
}

function syncWaveformBars(containerEl, pct) {
  const bars = containerEl?.querySelectorAll('.cm-audio-wave-bar');
  if (!bars || !bars.length) return;
  const activeCount = Math.round((pct / 100) * bars.length);
  bars.forEach((bar, idx) => bar.classList.toggle('is-played', idx < activeCount));
}

function syncSingleAudioPlayerDOM(audioId) {
  if (!audioId) return;
  const found = findAudioBlockEntry(audioId);
  const el = document.querySelector(`[data-audio-id="${CSS.escape(audioId)}"]`);
  if (!found || !el) return;
  const playing = isAudioBlockPlaying(audioId);
  const rawCur = getAudioBlockCurrentTime(audioId, found.blk.currentTime || 0);
  const fullDur = getAudioBlockDuration(audioId, found.blk.duration || 0);
  const trimStart = Math.max(0, Number(found.blk.trimStart) || 0);
  const trimEnd = (found.blk.trimEnd !== null && found.blk.trimEnd !== undefined && Number(found.blk.trimEnd) > trimStart)
    ? (fullDur > 0 ? Math.min(fullDur, Number(found.blk.trimEnd)) : Number(found.blk.trimEnd))
    : fullDur;
  const hasTrim = trimStart > 0.05 || (fullDur > 0 && trimEnd > trimStart && trimEnd < fullDur - 0.05);
  const dur = hasTrim ? Math.max(0.1, trimEnd - trimStart) : fullDur;
  const cur = hasTrim ? Math.max(0, Math.min(dur, rawCur - trimStart)) : rawCur;
  const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
  el.classList.toggle('is-playing', playing);
  const vinylPlayerEl = el.querySelector('.cm-vinyl-player');
  if (vinylPlayerEl) {
    vinylPlayerEl.classList.toggle('is-playing', playing);
    const zoomed = isVinylDiscZoomed(audioId);
    vinylPlayerEl.classList.toggle('is-zoomed', zoomed);
    const maskEl = vinylPlayerEl.querySelector('.cm-vinyl-mask');
    if (maskEl) maskEl.classList.toggle('is-zoomed', zoomed);
  }
  const vinylSleeveEl = el.querySelector('.cm-vs-player');
  if (vinylSleeveEl) {
    vinylSleeveEl.classList.toggle('is-playing', playing);
    vinylSleeveEl.classList.toggle('open', playing);
    const vsDisc = vinylSleeveEl.querySelector('.cm-vs-vinyl');
    if (vsDisc) vsDisc.classList.toggle('animated', playing);
    const vsToggle = vinylSleeveEl.querySelector('.cm-vs-toggle');
    if (vsToggle) {
      vsToggle.classList.toggle('pause', playing);
      vsToggle.classList.toggle('play', !playing);
      vsToggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      vsToggle.setAttribute('title', playing ? 'Pause' : (effectiveAudioSrc(found.blk) ? 'Play' : 'Add audio to play'));
    }
  }
  const fill = el.querySelector('.card-audio-seek-fill');
  const thumb = el.querySelector('.card-audio-seek-thumb');
  const curEl = el.querySelector('.card-audio-cur');
  const durEl = el.querySelector('.card-audio-dur');
  const seekEl = el.querySelector('.card-audio-seek');
  const playBtn = el.querySelector('.card-audio-play-btn');
  if (fill) fill.style.width = `${pct.toFixed(2)}%`;
  if (thumb) thumb.style.left = `${pct.toFixed(2)}%`;
  syncWaveformBars(el, pct);
  if (curEl) curEl.textContent = formatAudioTime(cur);
  if (durEl) durEl.textContent = dur > 0 ? formatAudioTime(dur) : '0:00';
  if (seekEl) {
    seekEl.setAttribute('aria-valuemax', String(Math.round(dur)));
    seekEl.setAttribute('aria-valuenow', String(Math.round(cur)));
  }
  if (playBtn && !playBtn.classList.contains('cm-vs-toggle')) {
    const isVinylBtn = playBtn.classList.contains('cm-vinyl-play');
    playBtn.innerHTML = audioPlayIconSVG(playing, isVinylBtn);
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }
  const loopBtn = el.querySelector('[data-audio-act="loop-cycle"]');
  if (loopBtn) {
    const loopMode = found.blk.loopMode || (found.blk.repeat ? 'one' : 'off');
    loopBtn.classList.toggle('is-active', loopMode !== 'off');
    loopBtn.classList.toggle('mode-one', loopMode === 'one');
    loopBtn.setAttribute('aria-label', `Loop (${loopMode})`);
    loopBtn.setAttribute('title', `Loop: ${loopMode}`);
  }
  const shufBtn = el.querySelector('[data-audio-act="shuffle"]');
  if (shufBtn) {
    shufBtn.classList.toggle('is-active', Boolean(found.blk.shuffle));
    shufBtn.setAttribute('aria-pressed', found.blk.shuffle ? 'true' : 'false');
  }
}

function syncAudioPlayers() {
  const activeIds = new Set();
  for (const n of nodes) {
    if (typeof isCanvasAudio === 'function' && isCanvasAudio(n)) {
      activeIds.add(n.id);
      const effSrc = effectiveAudioSrc(n.media);
      if (effSrc && (audioPlayerRegistry.has(n.id) || !n.media.duration)) {
        const entry = getOrCreateAudioState(n.id, n.media);
        if (entry) entry.nodeId = n.id;
      }
      syncSingleAudioPlayerDOM(n.id);
    }
    if (!Array.isArray(n.blocks)) continue;
    for (const blk of n.blocks) {
      if (blk.kind !== 'audio') continue;
      activeIds.add(blk.id);
      const effSrc = effectiveAudioSrc(blk);
      if (effSrc && (audioPlayerRegistry.has(blk.id) || !blk.duration)) {
        const entry = getOrCreateAudioState(blk.id, blk);
        if (entry) entry.nodeId = n.id;
      }
      syncSingleAudioPlayerDOM(blk.id);
    }
  }
  for (const [bid, entry] of audioPlayerRegistry.entries()) {
    if (!activeIds.has(bid)) {
      if (entry.audio) entry.audio.pause();
      if (entry.audioCtx && typeof entry.audioCtx.close === 'function') {
        entry.audioCtx.close().catch(() => {});
      }
      audioPlayerRegistry.delete(bid);
    }
  }
  for (const vid of Array.from(vinylZoomedSet)) {
    if (!activeIds.has(vid)) vinylZoomedSet.delete(vid);
  }
  for (const vid of Array.from(vinylDiscStates.keys())) {
    if (!activeIds.has(vid)) vinylDiscStates.delete(vid);
  }
  ensureVinylRafRunning(true);
}

function pauseAllOtherAudioPlayers(exceptBlockId) {
  for (const [bid, entry] of audioPlayerRegistry.entries()) {
    if (bid === exceptBlockId) continue;
    if (entry.audio && !entry.audio.paused) {
      entry.audio.pause();
      entry.playing = false;
      syncSingleAudioPlayerDOM(bid);
    }
  }
}

function toggleAudioPlayback(nodeId, blockId) {
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  const { blk } = found;
  const effSrc = effectiveAudioSrc(blk);
  if (!effSrc) {
    triggerCardAudioUpload(found.node.id, found.id);
    return;
  }
  const entry = getOrCreateAudioState(blockId, blk);
  if (!entry || !entry.audio) return;
  if (entry.audio.paused) {
    pauseAllOtherAudioPlayers(blockId);
    const trimStart = Math.max(0, Number(blk.trimStart) || 0);
    const fullDur = Number.isFinite(entry.audio.duration) && entry.audio.duration > 0 ? entry.audio.duration : (Number(blk.duration) || 0);
    const trimEnd = (blk.trimEnd !== null && blk.trimEnd !== undefined && Number(blk.trimEnd) > trimStart)
      ? (fullDur > 0 ? Math.min(fullDur, Number(blk.trimEnd)) : Number(blk.trimEnd))
      : fullDur;
    let targetTime = Number(blk.currentTime) || trimStart;
    if (targetTime < trimStart || (trimEnd > trimStart && targetTime >= trimEnd - 0.1)) {
      targetTime = trimStart;
    }
    if (Math.abs((entry.audio.currentTime || 0) - targetTime) > 0.2) {
      try { entry.audio.currentTime = targetTime; } catch {}
    }
    if (!entry.src && typeof isIdbMediaRef === 'function' && isIdbMediaRef(effSrc)) {
      entry._pendingPlay = true;
      return;
    }
    entry.audio.play().catch(() => {
      toast('Unable to play this audio source');
    });
  } else {
    entry._pendingPlay = false;
    entry.audio.pause();
  }
}

function stepAudioTrack(nodeId, blockId, dir, autoPlay = false, opts = {}) {
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  const curBlk = found.blk;
  const tracks = Array.isArray(curBlk.tracks) ? curBlk.tracks : [];
  if (tracks.length > 1) {
    const curTime = getAudioBlockCurrentTime(blockId, curBlk.currentTime || 0);
    if (dir < 0 && !opts.fromEnded && curTime > 3) {
      curBlk.currentTime = 0;
      const entry = audioPlayerRegistry.get(blockId);
      if (entry && entry.audio && entry.src) {
        try { entry.audio.currentTime = 0; } catch {}
      }
      syncSingleAudioPlayerDOM(blockId);
      persist();
      return;
    }

    const curIdx = Math.max(0, Math.min(tracks.length - 1, Math.round(Number(curBlk.activeTrackIndex) || 0)));
    const st = getVinylDiscState(blockId);
    let order = Array.isArray(st?.shuffleOrder) && st.shuffleOrder.length === tracks.length
      ? st.shuffleOrder
      : Array.from({ length: tracks.length }, (_, i) => i);
    if (curBlk.shuffle && (!st?.shuffleOrder || st.shuffleOrder.length !== tracks.length)) {
      order = buildVinylShuffleOrder(curIdx, tracks.length);
      if (st) st.shuffleOrder = order;
    } else if (!curBlk.shuffle && st) {
      order = Array.from({ length: tracks.length }, (_, i) => i);
      st.shuffleOrder = null;
    }
    const pos = Math.max(0, order.indexOf(curIdx));
    const np = pos + (dir >= 0 ? 1 : -1);
    const loopMode = curBlk.loopMode || (curBlk.repeat ? 'one' : 'off');
    if (opts.fromEnded && np >= order.length && loopMode !== 'all') {
      const entry = audioPlayerRegistry.get(blockId);
      if (entry && entry.audio) {
        entry.audio.pause();
        try { entry.audio.currentTime = 0; } catch {}
      }
      curBlk.currentTime = 0;
      syncSingleAudioPlayerDOM(blockId);
      ensureVinylRafRunning();
      return;
    }
    const wrappedPos = ((np % order.length) + order.length) % order.length;
    const nextIdx = order[wrappedPos];
    const nextTrk = tracks[nextIdx];
    const wasPlaying = autoPlay || isAudioBlockPlaying(blockId);
    const prevSnapshot = {
      title: curBlk.title || '',
      artist: curBlk.artist || '',
      coverSrc: curBlk.coverSrc || ''
    };
    const isVinyl = (curBlk.navigator || 'bar') === 'vinyl';
    if (isVinyl) {
      playVinylTransitionChime(getVinylBandEnergy(blockId, 0, 4));
    }
    patchAudioEntry(found, {
      activeTrackIndex: nextIdx,
      src: nextTrk.src || '',
      url: nextTrk.url || '',
      title: nextTrk.title || curBlk.title || 'Untitled Track',
      artist: nextTrk.artist || '',
      coverSrc: nextTrk.coverSrc || '',
      duration: nextTrk.duration || 0,
      currentTime: 0
    });
    if (isVinyl) {
      if (st) {
        st.burstFrom = dir < 0 ? 360 : -360;
        st.pendingBurst = true;
      }
      triggerVinylTrackTransitionDOM(blockId, prevSnapshot, dir);
      ensureVinylRafRunning(true);
    }
    const updated = findAudioBlockEntry(blockId);
    if (updated) {
      const nextEntry = getOrCreateAudioState(updated.id, updated.blk);
      if (nextEntry && nextEntry.audio) {
        try { nextEntry.audio.currentTime = 0; } catch {}
        if (wasPlaying) nextEntry.audio.play().catch(() => {});
      }
      syncSingleAudioPlayerDOM(updated.id);
    }
    return;
  }

  if (!found.isCanvasAudio && Array.isArray(found.node.blocks)) {
    const audioBlocks = found.node.blocks.filter(b => b.kind === 'audio');
    const playable = audioBlocks.filter(b => b.src);
    if (playable.length > 1) {
      const pIdx = playable.findIndex(b => b.id === blockId);
      let nextBlk;
      if (curBlk.shuffle && playable.length > 1) {
        const others = playable.filter(b => b.id !== blockId);
        nextBlk = others[Math.floor(Math.random() * others.length)];
      } else if (pIdx >= 0) {
        nextBlk = playable[(pIdx + dir + playable.length) % playable.length];
      } else {
        nextBlk = playable[0];
      }
      pauseAllOtherAudioPlayers(nextBlk.id);
      const nextEntry = getOrCreateAudioState(nextBlk.id, nextBlk);
      if (nextEntry && nextEntry.audio) {
        nextEntry.audio.currentTime = 0;
        nextBlk.currentTime = 0;
        if (autoPlay || isAudioBlockPlaying(blockId)) {
          nextEntry.audio.play().catch(() => {});
        }
        syncSingleAudioPlayerDOM(nextBlk.id);
      }
      return;
    }
  }
  const entry = audioPlayerRegistry.get(blockId);
  const dur = getAudioBlockDuration(blockId, curBlk.duration || 0);
  const cur = getAudioBlockCurrentTime(blockId, curBlk.currentTime || 0);
  const nextTime = dir < 0
    ? (cur > 3 ? 0 : Math.max(0, cur - 10))
    : Math.min(dur > 0 ? dur : cur + 10, cur + 10);
  curBlk.currentTime = Math.round(nextTime * 10) / 10;
  if (entry && entry.audio && entry.src) {
    try { entry.audio.currentTime = curBlk.currentTime; } catch {}
  }
  syncSingleAudioPlayerDOM(blockId);
  persist();
}

function triggerCardAudioUpload(nodeId, blockId, opts = {}) {
  if (!opts.directDevice && typeof window.openMediaPickerSession === 'function') {
    window.openMediaPickerSession({
      targetKind: 'audio',
      nodeId,
      blockId,
      mediaType: 'audio',
      accept: 'audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac',
      multiple: true,
      title: 'Choose Audio',
      onDeviceUpload: () => triggerCardAudioUpload(nodeId, blockId, { directDevice: true })
    });
    return;
  }
  if (!hiddenAudioFileInput) {
    hiddenAudioFileInput = document.createElement('input');
    hiddenAudioFileInput.type = 'file';
    hiddenAudioFileInput.accept = 'audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac';
    hiddenAudioFileInput.multiple = true;
    hiddenAudioFileInput.style.display = 'none';
    document.body.appendChild(hiddenAudioFileInput);
    hiddenAudioFileInput.addEventListener('change', () => {
      const files = Array.from(hiddenAudioFileInput.files || []).filter(isAudioFileObj);
      const info = pendingAudioTarget;
      pendingAudioTarget = null;
      hiddenAudioFileInput.value = '';
      if (!files.length || !info) return;
      if (files.length > 1) {
        readDroppedAudioPlaylistToBlock(files, info.nodeId, info.blockId);
      } else {
        readDroppedAudioToBlock(files[0], info.nodeId, info.blockId);
      }
      if (typeof window.saveUploadedFilesToLibrary === 'function') {
        const picked = files.slice();
        setTimeout(() => {
          toast(picked.length === 1 ? 'Audio attached' : `Attached ${picked.length} tracks`, {
            actionLabel: 'Save to Library',
            onAction: () => window.saveUploadedFilesToLibrary(picked)
          });
        }, 120);
      }
    });
  }
  pendingAudioTarget = { nodeId, blockId };
  hiddenAudioFileInput.click();
}

function triggerAudioCoverUpload(nodeId, audioId, opts = {}) {
  const found = findAudioBlockEntry(audioId);
  if (!found) return;
  if (!opts.directDevice && typeof window.openMediaPickerSession === 'function') {
    window.openMediaPickerSession({
      targetKind: 'audio-cover',
      nodeId: found.node.id,
      blockId: found.id,
      mediaType: 'image',
      accept: 'image/*',
      multiple: false,
      title: 'Choose Cover Art',
      onDeviceUpload: () => triggerAudioCoverUpload(nodeId, audioId, { directDevice: true })
    });
    return;
  }
  if (!found.isCanvasAudio) {
    triggerCardImageUpload(nodeId, audioId, 'coverSrc', { directDevice: true });
    return;
  }
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', () => {
    const file = inp.files && inp.files[0];
    inp.remove();
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const clean = sanitizeImageSrc(reader.result);
      if (clean) {
        updateCanvasMedia(found.node.id, { coverSrc: clean });
        if (typeof window.saveUploadedFileToLibrary === 'function') {
          toast('Cover art updated', {
            actionLabel: 'Save to Library',
            onAction: () => window.saveUploadedFileToLibrary(file)
          });
        }
      }
    };
    reader.readAsDataURL(file);
  });
  inp.click();
}

function readDroppedAudioPlaylistToBlock(files, nodeId, blockId) {
  const audioFiles = Array.from(files || []).filter(isAudioFileObj).slice(0, 24);
  if (!audioFiles.length) return;
  if (audioFiles.length === 1) {
    readDroppedAudioToBlock(audioFiles[0], nodeId, blockId);
    return;
  }
  const MAX_PERSIST_BYTES = 6 * 1024 * 1024;
  const resolved = new Array(audioFiles.length);
  let remaining = audioFiles.length;
  const commitPlaylist = () => {
    const tracks = resolved.filter(Boolean);
    if (!tracks.length) return;
    const found = findAudioBlockEntry(blockId);
    if (!found) return;
    openAudioSourceBlockId = null;
    patchAudioEntry(found, {
      tracks,
      activeTrackIndex: 0,
      src: tracks[0].src,
      url: '',
      title: tracks[0].title,
      artist: tracks[0].artist || found.blk.artist || '',
      coverSrc: tracks[0].coverSrc || found.blk.coverSrc || '',
      currentTime: 0,
      duration: 0
    });
    const updated = findAudioBlockEntry(blockId);
    if (updated) {
      getOrCreateAudioState(updated.id, updated.blk);
      syncSingleAudioPlayerDOM(updated.id);
    }
    toast(`Loaded ${tracks.length} tracks into playlist`);
  };
  audioFiles.forEach((file, idx) => {
    const cleanTitle = deriveAudioTitleFromFilename(file.name);
    if (file.size <= MAX_PERSIST_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const clean = sanitizeAudioSrc(reader.result);
          if (clean) {
            resolved[idx] = { id: `trk_${idx}_${Date.now().toString(36)}`, title: cleanTitle, artist: '', src: clean, coverSrc: '', duration: 0 };
          }
        }
        remaining--;
        if (remaining === 0) commitPlaylist();
      };
      reader.onerror = () => { remaining--; if (remaining === 0) commitPlaylist(); };
      reader.readAsDataURL(file);
    } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      resolved[idx] = { id: `trk_${idx}_${Date.now().toString(36)}`, title: cleanTitle, artist: '', src: URL.createObjectURL(file), coverSrc: '', duration: 0 };
      remaining--;
      if (remaining === 0) commitPlaylist();
    } else {
      remaining--;
      if (remaining === 0) commitPlaylist();
    }
  });
}

function readDroppedAudioToBlock(file, nodeId, blockId) {
  if (!isAudioFileObj(file)) {
    toast('Drop an audio file (MP3, WAV, OGG, M4A, or FLAC)');
    return;
  }
  const MAX_PERSIST_BYTES = 6 * 1024 * 1024;
  const applyLoadedSrc = (srcUrl, isSessionOnly) => {
    const found = findAudioBlockEntry(blockId);
    if (!found) return;
    const prevTitle = found.blk.title || '';
    const nextTitle = (!prevTitle || prevTitle === 'Untitled Track' || prevTitle === 'Audio track')
      ? deriveAudioTitleFromFilename(file.name)
      : prevTitle;
    openAudioSourceBlockId = null;
    patchAudioEntry(found, {
      src: srcUrl,
      url: '',
      title: nextTitle,
      currentTime: 0,
      duration: 0
    });
    const updated = findAudioBlockEntry(blockId);
    if (updated) {
      getOrCreateAudioState(updated.id, updated.blk);
      syncSingleAudioPlayerDOM(blockId);
    }
    toast(isSessionOnly ? 'Large local audio loaded for this session' : `Loaded "${nextTitle}"`);
  };
  if (file.size <= MAX_PERSIST_BYTES) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const clean = sanitizeAudioSrc(reader.result);
        if (clean) applyLoadedSrc(clean, false);
        else toast('Unsupported audio file format');
      }
    };
    reader.readAsDataURL(file);
  } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    applyLoadedSrc(URL.createObjectURL(file), true);
  }
}

function beginAudioTitleEdit(titleEl) {
  if (!titleEl || titleEl.classList.contains('is-editing')) return;
  const blockId = titleEl.dataset.blkId || titleEl.dataset.audioTitle;
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  titleEl.classList.add('is-editing');
  titleEl.setAttribute('contenteditable', 'true');
  titleEl.setAttribute('spellcheck', 'false');
  titleEl.textContent = found.blk.title || '';
  titleEl.focus();
  const range = document.createRange();
  range.selectNodeContents(titleEl);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  const finish = (save) => {
    titleEl.removeEventListener('blur', onBlur);
    titleEl.removeEventListener('keydown', onKey);
    titleEl.classList.remove('is-editing');
    titleEl.removeAttribute('contenteditable');
    if (save) {
      const next = (titleEl.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 96);
      if (next && next !== found.blk.title) {
        patchAudioEntry(found, { title: next });
        return;
      }
    }
    titleEl.textContent = found.blk.title || 'Untitled Track';
  };
  const onBlur = () => finish(true);
  const onKey = (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
  };
  titleEl.addEventListener('blur', onBlur);
  titleEl.addEventListener('keydown', onKey);
}

function beginAudioArtistEdit(artistEl) {
  if (!artistEl || artistEl.classList.contains('is-editing')) return;
  const blockId = artistEl.dataset.blkId || artistEl.dataset.audioArtist;
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  artistEl.classList.add('is-editing');
  artistEl.classList.remove('is-placeholder');
  artistEl.setAttribute('contenteditable', 'true');
  artistEl.setAttribute('spellcheck', 'false');
  artistEl.textContent = found.blk.artist || '';
  artistEl.focus();
  const range = document.createRange();
  range.selectNodeContents(artistEl);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  const finish = (save) => {
    artistEl.removeEventListener('blur', onBlur);
    artistEl.removeEventListener('keydown', onKey);
    artistEl.classList.remove('is-editing');
    artistEl.removeAttribute('contenteditable');
    if (save) {
      const next = (artistEl.textContent || '').replace(/\r?\n/g, ' ').trim().slice(0, 80);
      if (next !== (found.blk.artist || '')) {
        patchAudioEntry(found, { artist: next });
        return;
      }
    }
    const val = found.blk.artist || '';
    artistEl.classList.toggle('is-placeholder', !val);
    artistEl.textContent = val || 'Artist';
  };
  const onBlur = () => finish(true);
  const onKey = (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
  };
  artistEl.addEventListener('blur', onBlur);
  artistEl.addEventListener('keydown', onKey);
}

function updateAudioSeekFromClientX(seekEl, clientX, commit = false) {
  const blockId = seekEl.dataset.blkId || seekEl.dataset.audioSeek;
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  const rect = seekEl.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  const fullDur = getAudioBlockDuration(blockId, found.blk.duration || 0);
  const trimStart = Math.max(0, Number(found.blk.trimStart) || 0);
  const trimEnd = (found.blk.trimEnd !== null && found.blk.trimEnd !== undefined && Number(found.blk.trimEnd) > trimStart)
    ? (fullDur > 0 ? Math.min(fullDur, Number(found.blk.trimEnd)) : Number(found.blk.trimEnd))
    : fullDur;
  const hasTrim = trimStart > 0.05 || (fullDur > 0 && trimEnd > trimStart && trimEnd < fullDur - 0.05);
  const dur = hasTrim ? Math.max(0.1, trimEnd - trimStart) : fullDur;
  const displayTime = dur > 0 ? ratio * dur : 0;
  const nextTime = hasTrim ? trimStart + displayTime : displayTime;
  const pct = ratio * 100;
  const fill = seekEl.querySelector('.card-audio-seek-fill');
  const thumb = seekEl.querySelector('.card-audio-seek-thumb');
  const host = seekEl.closest('[data-audio-id]') || seekEl.closest('.card-audio-progress-wrap');
  const curEl = host?.querySelector('.card-audio-cur');
  if (fill) fill.style.width = `${pct.toFixed(2)}%`;
  if (thumb) thumb.style.left = `${pct.toFixed(2)}%`;
  syncWaveformBars(seekEl, pct);
  if (curEl) curEl.textContent = formatAudioTime(displayTime);
  if (commit) {
    found.blk.currentTime = Math.round(nextTime * 10) / 10;
    const entry = audioPlayerRegistry.get(blockId);
    if (entry && entry.audio && entry.src && fullDur > 0) {
      try { entry.audio.currentTime = nextTime; } catch {}
    }
    persist();
    syncSingleAudioPlayerDOM(blockId);
  }
}

$('#nodes').addEventListener('click', e => {
  const audBtn = e.target.closest('[data-audio-act]');
  if (!audBtn) {
    // Clicking inside a zoomed vinyl player outside the disc docks it cleanly
    const zoomedPlayer = e.target.closest('.cm-vinyl-player.is-zoomed');
    if (zoomedPlayer && !e.target.closest('.cm-vinyl-mask, button, [data-audio-seek], [data-audio-title], [data-audio-artist], .is-audio-edit-layout')) {
      const aid = zoomedPlayer.dataset.vinylPlayer;
      if (aid && vinylZoomedSet.has(aid)) {
        vinylZoomedSet.delete(aid);
        zoomedPlayer.classList.remove('is-zoomed');
        const maskEl = zoomedPlayer.querySelector('.cm-vinyl-mask');
        if (maskEl) {
          maskEl.classList.remove('is-zoomed');
          maskEl.title = 'Click to inspect disc • Drop image for cover';
        }
        ensureVinylRafRunning();
      }
    }
    return;
  }
  if (audBtn.closest('.is-audio-edit-layout')) { e.stopPropagation(); e.preventDefault(); return; }
  if (audBtn.dataset.audioAct === 'upload' && e.target.closest('[data-stop-audio-pick]') && !audBtn.classList.contains('card-audio-upload-btn')) return;
  if (audBtn.dataset.audioAct === 'zoom-disc' && e.target.closest('[data-stop-zoom], .cm-vinyl-cover-btn')) return;
  e.stopPropagation();
  const act = audBtn.dataset.audioAct;
  const nodeId = audBtn.dataset.blkNode;
  const blockId = audBtn.dataset.blkId;
  const found = findAudioBlockEntry(blockId);
  if (!found) return;
  if (found.isCanvasAudio) {
    setSelection([found.node.id], found.node.id);
  }
  if (act === 'play') {
    toggleAudioPlayback(found.node.id, found.id);
  } else if (act === 'zoom-disc') {
    const zoomed = !vinylZoomedSet.has(found.id);
    if (zoomed) vinylZoomedSet.add(found.id);
    else vinylZoomedSet.delete(found.id);
    const vpEl = audBtn.closest('.cm-vinyl-player');
    if (vpEl) vpEl.classList.toggle('is-zoomed', zoomed);
    audBtn.classList.toggle('is-zoomed', zoomed);
    audBtn.title = zoomed ? 'Click to dock disc' : 'Click to inspect disc • Drop image for cover';
    ensureVinylRafRunning();
  } else if (act === 'like') {
    patchAudioEntry(found, { liked: !found.blk.liked });
  } else if (act === 'shuffle') {
    const nextShuf = !found.blk.shuffle;
    const st = getVinylDiscState(found.id);
    if (st) {
      const trks = Array.isArray(found.blk.tracks) ? found.blk.tracks : [];
      const curIdx = trks.length ? Math.max(0, Math.min(trks.length - 1, Math.round(Number(found.blk.activeTrackIndex) || 0))) : 0;
      st.shuffleOrder = (nextShuf && trks.length > 1) ? buildVinylShuffleOrder(curIdx, trks.length) : null;
    }
    patchAudioEntry(found, { shuffle: nextShuf });
  } else if (act === 'repeat') {
    const nextRep = !found.blk.repeat;
    const entry = audioPlayerRegistry.get(found.id);
    if (entry && entry.audio) entry.audio.loop = nextRep;
    patchAudioEntry(found, { repeat: nextRep, loopMode: nextRep ? 'one' : 'off' });
  } else if (act === 'loop-cycle') {
    const curMode = found.blk.loopMode || (found.blk.repeat ? 'one' : 'off');
    const nextMode = curMode === 'off' ? 'all' : (curMode === 'all' ? 'one' : 'off');
    const entry = audioPlayerRegistry.get(found.id);
    if (entry && entry.audio) entry.audio.loop = (nextMode === 'one');
    patchAudioEntry(found, { loopMode: nextMode, repeat: nextMode !== 'off' });
  } else if (act === 'prev') {
    stepAudioTrack(found.node.id, found.id, -1, false);
  } else if (act === 'next') {
    stepAudioTrack(found.node.id, found.id, 1, false);
  } else if (act === 'cover') {
    triggerAudioCoverUpload(found.node.id, found.id);
  } else if (act === 'cycle-nav') {
    const order = typeof VALID_AUDIO_NAVIGATORS !== 'undefined' ? VALID_AUDIO_NAVIGATORS : ['bar', 'waveform', 'minimal', 'editorial', 'vinyl', 'vinyl-sleeve', 'none'];
    const cur = found.blk.navigator || (found.isCanvasAudio ? 'bar' : 'editorial');
    const next = order[(order.indexOf(cur) + 1) % order.length];
    patchAudioEntry(found, { navigator: next });
  } else if (act === 'toggle-src') {
    openAudioSourceBlockId = openAudioSourceBlockId === found.id ? null : found.id;
    delete measuredHeights[found.node.id];
    layout();
    render();
    if (openAudioSourceBlockId === found.id) {
      requestAnimationFrame(() => {
        const inp = document.querySelector(`[data-audio-url-input="${CSS.escape(found.id)}"]`);
        if (inp) inp.focus();
      });
    }
  } else if (act === 'close-src') {
    openAudioSourceBlockId = null;
    delete measuredHeights[found.node.id];
    layout();
    render();
  } else if (act === 'upload') {
    triggerCardAudioUpload(found.node.id, found.id);
  } else if (act === 'url') {
    const bar = audBtn.closest('.card-audio-source-bar, .card-video-form');
    const inp = bar?.querySelector(`[data-audio-url-input="${CSS.escape(found.id)}"]`);
    const raw = inp ? inp.value.trim() : '';
    const clean = sanitizeAudioSrc(raw);
    if (!clean) {
      toast('Paste a valid http(s) or data audio URL (MP3, WAV, OGG, M4A)');
      return;
    }
    const prevTitle = found.blk.title || '';
    const isData = /^data:/i.test(raw);
    const urlTail = !isData ? (raw.split('?')[0].split('/').pop() || '') : '';
    const nextTitle = (!prevTitle || prevTitle === 'Untitled Track' || prevTitle === 'Audio track') && urlTail
      ? deriveAudioTitleFromFilename(decodeURIComponent(urlTail))
      : (prevTitle || 'Audio track');
    openAudioSourceBlockId = null;
    patchAudioEntry(found, {
      src: clean,
      url: isData ? '' : raw,
      title: nextTitle,
      currentTime: 0,
      duration: 0
    });
    const updated = findAudioBlockEntry(found.id);
    if (updated) {
      getOrCreateAudioState(updated.id, updated.blk);
      syncSingleAudioPlayerDOM(updated.id);
    }
  }
});

$('#nodes').addEventListener('dblclick', e => {
  const artistEl = e.target.closest('[data-audio-artist]');
  if (artistEl) {
    if (artistEl.closest('.is-audio-edit-layout')) return;
    e.stopPropagation();
    e.preventDefault();
    beginAudioArtistEdit(artistEl);
    return;
  }
  const titleEl = e.target.closest('[data-audio-title]');
  if (titleEl) {
    if (titleEl.closest('.is-audio-edit-layout')) return;
    e.stopPropagation();
    e.preventDefault();
    beginAudioTitleEdit(titleEl);
  }
});

$('#nodes').addEventListener('pointerdown', e => {
  const editCard = e.target.closest('.node.is-audio-edit-layout');
  if (editCard && e.button === 0) {
    const compEl = e.target.closest('[data-audio-comp]');
    if (compEl) {
      e.preventDefault();
      e.stopPropagation();
      const compKey = compEl.dataset.audioComp;
      const nid = editCard.dataset.id;
      const rect = compEl.getBoundingClientRect();
      highlightPickup(compEl);
      if (pickupDepth.surface) {
        pickupDepth.surface.setAttribute('data-pressed', '');
        pickupDepth.surface.setAttribute('data-held', '');
      }
      document.body.classList.add('block-held');
      const ghost = compEl.cloneNode(true);
      ghost.classList.add('audio-comp-drag-ghost');
      ghost.style.width = `${Math.max(24, rect.width).toFixed(1)}px`;
      ghost.style.height = `${Math.max(24, rect.height).toFixed(1)}px`;
      ghost.style.left = `${rect.left.toFixed(1)}px`;
      ghost.style.top = `${rect.top.toFixed(1)}px`;
      ghost.style.transform = 'translate3d(0, 0, 0) scale(1.035)';
      document.body.appendChild(ghost);
      compEl.classList.add('is-comp-preview-slot');
      audioCompDrag = {
        nodeId: nid,
        compKey,
        host: editCard,
        sourceEl: compEl,
        ghost,
        startX: e.clientX,
        startY: e.clientY,
        targetKey: compKey
      };
      return;
    }
  }
  const seekEl = e.target.closest('.card-audio-seek');
  if (!seekEl || e.button !== 0 || seekEl.closest('.is-audio-edit-layout')) return;
  e.preventDefault();
  e.stopPropagation();
  audioSeekDrag = { seekEl };
  updateAudioSeekFromClientX(seekEl, e.clientX, false);
});

window.addEventListener('pointermove', e => {
  if (audioCompDrag) {
    const { ghost, startX, startY, host, compKey } = audioCompDrag;
    if (ghost) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      ghost.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.035)`;
    }
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-audio-comp]');
    if (under && host.contains(under) && under.dataset.audioComp !== compKey) {
      highlightPickup(under);
      audioCompDrag.targetKey = under.dataset.audioComp;
    } else if (audioCompDrag.sourceEl) {
      highlightPickup(audioCompDrag.sourceEl);
      audioCompDrag.targetKey = compKey;
    }
    return;
  }
  if (!audioSeekDrag) return;
  updateAudioSeekFromClientX(audioSeekDrag.seekEl, e.clientX, false);
});

window.addEventListener('pointerup', e => {
  if (audioCompDrag) {
    const { nodeId: nid, compKey, host, ghost, targetKey } = audioCompDrag;
    audioCompDrag = null;
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    host.querySelectorAll('[data-audio-comp]').forEach(el => {
      el.classList.remove('is-comp-preview-slot', 'is-comp-dragging', 'is-comp-drop-target');
    });
    if (pickupDepth.surface) {
      pickupDepth.surface.removeAttribute('data-pressed');
      pickupDepth.surface.removeAttribute('data-held');
    }
    document.body.classList.remove('block-held');
    clearPickupDepth();
    if (targetKey && targetKey !== compKey) {
      const targetNode = node(nid);
      if (targetNode && isCanvasAudio(targetNode)) {
        const curOrder = normalizeAudioComponentOrder(targetNode.media?.componentOrder);
        const fromIdx = curOrder.indexOf(compKey);
        const toIdx = curOrder.indexOf(targetKey);
        if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
          curOrder.splice(fromIdx, 1);
          curOrder.splice(toIdx, 0, compKey);
          updateCanvasMedia(nid, { componentOrder: curOrder });
        }
      }
    }
    return;
  }
  if (!audioSeekDrag) return;
  const { seekEl } = audioSeekDrag;
  audioSeekDrag = null;
  updateAudioSeekFromClientX(seekEl, e.clientX, true);
});

$('#nodes').addEventListener('keydown', e => {
  const audUrlInp = e.target.closest('[data-audio-url-input]');
  if (audUrlInp) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const btn = audUrlInp.closest('.card-audio-source-bar, .card-video-form')?.querySelector('[data-audio-act="url"]');
      if (btn) btn.click();
    } else if (e.key === 'Escape') {
      openAudioSourceBlockId = null;
      const bid = audUrlInp.dataset.audioUrlInput;
      const found = findAudioBlockEntry(bid);
      if (found) delete measuredHeights[found.node.id];
      layout();
      render();
    }
    return;
  }
  const seekEl = e.target.closest('.card-audio-seek');
  if (seekEl && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    e.stopPropagation();
    const blockId = seekEl.dataset.blkId;
    const found = findAudioBlockEntry(blockId);
    if (!found) return;
    const dur = getAudioBlockDuration(blockId, found.blk.duration || 0);
    const cur = getAudioBlockCurrentTime(blockId, found.blk.currentTime || 0);
    const step = e.shiftKey ? 15 : 5;
    const next = Math.max(0, Math.min(dur > 0 ? dur : cur + step, cur + (e.key === 'ArrowRight' ? step : -step)));
    found.blk.currentTime = Math.round(next * 10) / 10;
    const entry = audioPlayerRegistry.get(blockId);
    if (entry && entry.audio && entry.src) {
      try { entry.audio.currentTime = found.blk.currentTime; } catch {}
    }
    syncSingleAudioPlayerDOM(blockId);
    persist();
  }
});

function insertUploadedFilesIntoCard(files, nodeId, dropBlockIndex = -1) {
  const target = node(nodeId);
  if (!target || isCanvasContainer(target) || isCanvasMedia(target) || isPageRoot(target)) return false;
  const mediaFiles = Array.from(files || []).filter(f => f && (isAudioFileObj(f) || (f.type && (f.type.startsWith('image/') || f.type.startsWith('video/')))));
  if (!mediaFiles.length) return false;

  const MAX_PERSIST_BYTES = 7 * 1024 * 1024;
  const cardWidth = positions[nodeId]?.width || 260;
  const innerW = Math.max(180, cardWidth - 28);
  const resolvedSpecs = new Array(mediaFiles.length);
  let remaining = mediaFiles.length;

  const commitAll = () => {
    const valid = resolvedSpecs.filter(Boolean);
    if (!valid.length) return;
    const host = node(nodeId);
    if (!host) return;
    pushHistory();
    let anchor = dropBlockIndex;
    valid.forEach((spec, idx) => {
      const insertedKey = insertCardItem(host, spec, anchor, false);
      if (insertedKey && typeof anchor === 'object' && anchor && !anchor.beside && idx === 0) {
        anchor = { anchorKey: insertedKey, mode: 'below' };
      } else if (Number.isInteger(anchor) && anchor >= 0) {
        anchor++;
      } else if (typeof anchor === 'string') {
        anchor = { anchorKey: insertedKey, mode: 'below' };
      }
    });
    delete measuredHeights[nodeId];
    setSelection([nodeId], nodeId);
    layout();
    persist();
    render();
    const label = valid.length === 1 ? valid[0].label.toLowerCase() : `${valid.length} media items`;
    toast(`Added ${label} to "${host.title || 'Card'}"`);
  };

  mediaFiles.forEach((file, idx) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const clean = sanitizeImageSrc(reader.result);
          if (clean) {
            resolvedSpecs[idx] = {
              kind: 'custom-block',
              blockKind: 'image',
              label: 'Photo',
              mediaData: { src: clean, height: Math.max(114, Math.min(200, Math.round(innerW * 0.62))) }
            };
          }
        }
        remaining--;
        if (remaining === 0) commitAll();
      };
      reader.onerror = () => { remaining--; if (remaining === 0) commitAll(); };
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('video/')) {
      const h = Math.max(132, Math.min(200, Math.round(innerW * (9 / 16))));
      if (file.size <= MAX_PERSIST_BYTES) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolvedSpecs[idx] = {
              kind: 'custom-block',
              blockKind: 'video',
              label: 'Video',
              mediaData: { url: '', embedUrl: reader.result, isDirectVideo: true, height: h }
            };
          }
          remaining--;
          if (remaining === 0) commitAll();
        };
        reader.onerror = () => { remaining--; if (remaining === 0) commitAll(); };
        reader.readAsDataURL(file);
      } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blobUrl = URL.createObjectURL(file);
        resolvedSpecs[idx] = {
          kind: 'custom-block',
          blockKind: 'video',
          label: 'Video',
          mediaData: { url: '', embedUrl: blobUrl, isDirectVideo: true, height: h }
        };
        toast('Large local video loaded for this session');
        remaining--;
        if (remaining === 0) commitAll();
      } else {
        remaining--;
        if (remaining === 0) commitAll();
      }
    } else if (isAudioFileObj(file)) {
      const cleanTitle = deriveAudioTitleFromFilename(file.name);
      if (file.size <= MAX_PERSIST_BYTES) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            const cleanSrc = sanitizeAudioSrc(reader.result);
            if (cleanSrc) {
              resolvedSpecs[idx] = {
                kind: 'custom-block',
                blockKind: 'audio',
                label: 'Audio',
                mediaData: { src: cleanSrc, url: '', title: cleanTitle, liked: false, currentTime: 0, duration: 0, height: 108 }
              };
            }
          }
          remaining--;
          if (remaining === 0) commitAll();
        };
        reader.onerror = () => { remaining--; if (remaining === 0) commitAll(); };
        reader.readAsDataURL(file);
      } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blobUrl = URL.createObjectURL(file);
        resolvedSpecs[idx] = {
          kind: 'custom-block',
          blockKind: 'audio',
          label: 'Audio',
          mediaData: { src: blobUrl, url: '', title: cleanTitle, liked: false, currentTime: 0, duration: 0, height: 108 }
        };
        toast('Large local audio loaded for this session');
        remaining--;
        if (remaining === 0) commitAll();
      } else {
        remaining--;
        if (remaining === 0) commitAll();
      }
    }
  });
  return true;
}

const SPECIFIC_MEDIA_FILE_DROP_SEL = '[data-cw-img-drop], [data-audio-cover-drop], .card-media-block[data-custom-kind="audio"] .card-media-placeholder, .card-media-block[data-custom-kind="audio"] .card-audio-player, .card-media-block[data-custom-kind="image"] .card-media-placeholder, .card-media-block[data-custom-kind="image"] .card-media-frame, .card-media-block[data-custom-kind="video"] .card-media-placeholder, .card-media-block[data-custom-kind="video"] .card-media-frame, [data-cm-drop], .node.is-canvas-media .cm-frame';

function clearCardFileDropHighlights() {
  $$('#nodes .is-dragover').forEach(el => el.classList.remove('is-dragover'));
  $$('#nodes .node.is-media-drop-target').forEach(el => el.classList.remove('is-media-drop-target'));
  clearTableCellDropTargets();
}

function insertUploadedFilesIntoTableCell(files, nodeId, tableKey, row, col) {
  const all = Array.from(files || []).filter(Boolean);
  if (!all.length) return false;
  const imgFiles = all.filter(f => f.type && f.type.startsWith('image/'));
  const audioFiles = all.filter(isAudioFileObj);
  const videoFiles = all.filter(f => f.type && f.type.startsWith('video/'));
  const pdfFiles = all.filter(f => (f.type === 'application/pdf') || /\.pdf$/i.test(f.name || ''));

  const readAsDataUrl = (file) => new Promise((resolve) => {
    if (!file || file.size > 7 * 1024 * 1024) { resolve(''); return; }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });

  if (imgFiles.length > 1) {
    Promise.all(imgFiles.map(async (f, i) => ({
      id: `gi_${Date.now().toString(36)}_${i}`,
      src: sanitizeImageSrc(await readAsDataUrl(f)),
      caption: ''
    }))).then(items => {
      const clean = items.filter(it => it.src);
      if (clean.length) {
        insertItemIntoTableCell(nodeId, tableKey, row, col, { kind: 'gallery', galleryLayout: 'grid', items: clean });
        toast(`Added ${clean.length} photos as gallery`);
      }
    });
    return true;
  }
  if (audioFiles.length > 1) {
    Promise.all(audioFiles.map(async (f, i) => ({
      id: `trk_${Date.now().toString(36)}_${i}`,
      title: (f.name || 'Track').replace(/\.[^/.]+$/, '').slice(0, 60),
      artist: '',
      src: sanitizeAudioSrc(await readAsDataUrl(f)),
      duration: 0
    }))).then(tracks => {
      const clean = tracks.filter(t => t.src);
      if (clean.length) {
        insertItemIntoTableCell(nodeId, tableKey, row, col, {
          kind: 'audio',
          navigator: 'editorial',
          title: clean[0].title,
          src: clean[0].src,
          tracks: clean,
          activeTrackIndex: 0
        });
        toast(`Added ${clean.length}-track audio player to cell`);
      }
    });
    return true;
  }
  const single = imgFiles[0] || audioFiles[0] || videoFiles[0] || pdfFiles[0];
  if (!single) {
    toast('Drop an audio, image, video, or PDF file');
    return false;
  }
  const baseName = (single.name || '').replace(/\.[^/.]+$/, '').slice(0, 80);
  readAsDataUrl(single).then(dataUrl => {
    if (!dataUrl) { toast('File is too large to embed directly (max 7 MB)'); return; }
    if (isAudioFileObj(single)) {
      const clean = sanitizeAudioSrc(dataUrl);
      if (clean) {
        insertItemIntoTableCell(nodeId, tableKey, row, col, { kind: 'audio', navigator: 'editorial', title: baseName || 'Audio track', src: clean });
        toast('Added audio to table cell');
      }
    } else if (single.type && single.type.startsWith('image/')) {
      const clean = sanitizeImageSrc(dataUrl);
      if (clean) {
        insertItemIntoTableCell(nodeId, tableKey, row, col, { kind: 'image', src: clean, fit: isPngImageSrc(clean) ? 'contain' : 'cover' });
        toast('Added photo to table cell');
      }
    } else if (single.type && single.type.startsWith('video/')) {
      insertItemIntoTableCell(nodeId, tableKey, row, col, { kind: 'video', url: single.name || '', embedUrl: dataUrl, isDirectVideo: true });
      toast('Added video to table cell');
    } else {
      insertItemIntoTableCell(nodeId, tableKey, row, col, { kind: 'pdf', title: baseName || 'PDF Document', src: dataUrl });
      toast('Added PDF to table cell');
    }
  });
  return true;
}

$('#nodes').addEventListener('dragover', e => {
  if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
  const dropZone = e.target.closest(SPECIFIC_MEDIA_FILE_DROP_SEL);
  if (dropZone) {
    e.preventDefault();
    e.stopPropagation();
    $$('#nodes .is-dragover').forEach(el => { if (el !== dropZone) el.classList.remove('is-dragover'); });
    $$('#nodes .node.is-media-drop-target').forEach(el => el.classList.remove('is-media-drop-target'));
    clearTableCellDropTargets();
    dropZone.classList.add('is-dragover');
    return;
  }
  const tblCell = e.target.closest('[data-table-cell]');
  if (tblCell) {
    e.preventDefault();
    e.stopPropagation();
    $$('#nodes .is-dragover').forEach(el => el.classList.remove('is-dragover'));
    $$('#nodes .node.is-media-drop-target').forEach(el => el.classList.remove('is-media-drop-target'));
    $$('#nodes [data-table-cell].is-cell-drop-target').forEach(el => { if (el !== tblCell) el.classList.remove('is-cell-drop-target'); });
    tblCell.classList.add('is-cell-drop-target');
    return;
  }
  const cardEl = e.target.closest('.node:not(.is-canvas-container):not(.is-canvas-media):not(.is-page-root)');
  if (!cardEl) return;
  e.preventDefault();
  e.stopPropagation();
  $$('#nodes .is-dragover').forEach(el => el.classList.remove('is-dragover'));
  clearTableCellDropTargets();
  $$('#nodes .node.is-media-drop-target').forEach(el => { if (el !== cardEl) el.classList.remove('is-media-drop-target'); });
  cardEl.classList.add('is-media-drop-target');
});

$('#nodes').addEventListener('dragleave', e => {
  const dropZone = e.target.closest(SPECIFIC_MEDIA_FILE_DROP_SEL);
  if (dropZone && !dropZone.contains(e.relatedTarget)) {
    dropZone.classList.remove('is-dragover');
  }
  const cardEl = e.target.closest('.node:not(.is-canvas-container):not(.is-canvas-media):not(.is-page-root)');
  if (cardEl && !cardEl.contains(e.relatedTarget)) {
    cardEl.classList.remove('is-media-drop-target');
  }
});

$('#nodes').addEventListener('drop', e => {
  const dropZone = e.target.closest(SPECIFIC_MEDIA_FILE_DROP_SEL);
  const tblCell = !dropZone ? e.target.closest('[data-table-cell]') : null;
  const cardEl = (!dropZone && !tblCell) ? e.target.closest('.node:not(.is-canvas-container):not(.is-canvas-media):not(.is-page-root)') : null;
  if (!dropZone && !tblCell && !cardEl) return;
  const files = Array.from(e.dataTransfer?.files || []);
  const file = files[0];
  clearCardFileDropHighlights();
  if (!file) return;
  e.preventDefault();
  e.stopPropagation();

  if (tblCell) {
    insertUploadedFilesIntoTableCell(
      files,
      tblCell.dataset.tableCell,
      tblCell.dataset.tableKey || 'table',
      Number(tblCell.dataset.row),
      Number(tblCell.dataset.col)
    );
    return;
  }

  if (dropZone) {
    if (dropZone.hasAttribute('data-audio-cover-drop')) {
      const audBlk = dropZone.closest('.card-media-block[data-custom-kind="audio"]');
      const audNodeEl = !audBlk ? dropZone.closest('.node.is-canvas-media.cm-kind-audio') : null;
      if (audBlk && file.type && file.type.startsWith('image/')) {
        readDroppedImageToBlock(file, audBlk.dataset.customNode, audBlk.dataset.customBlock, 'coverSrc');
      } else if (audBlk && isAudioFileObj(file)) {
        readDroppedAudioToBlock(file, audBlk.dataset.customNode, audBlk.dataset.customBlock);
      } else if (audNodeEl && file.type && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== 'string') return;
          const clean = sanitizeImageSrc(reader.result);
          if (clean) updateCanvasMedia(audNodeEl.dataset.id, { coverSrc: clean });
        };
        reader.readAsDataURL(file);
      } else if (audNodeEl && isAudioFileObj(file)) {
        readDroppedAudioToBlock(file, audNodeEl.dataset.id, audNodeEl.dataset.id);
      } else {
        toast('Drop an image for cover art or an audio file');
      }
      return;
    }
    if (dropZone.hasAttribute('data-cm-drop') || dropZone.classList.contains('cm-frame')) {
      const mediaNodeEl = dropZone.closest('.node.is-canvas-media');
      if (mediaNodeEl) {
        const mn = node(mediaNodeEl.dataset.id);
        const imgFiles = files.filter(f => f && f.type && f.type.startsWith('image/'));
        if (mn && ((typeof isCanvasGallery === 'function' && isCanvasGallery(mn)) || (mn.media?.mediaType === 'image' && imgFiles.length > 1))) {
          if (imgFiles.length) {
            addImageFilesToGalleryNode(mn.id, imgFiles);
          } else {
            toast('Drop image files into the gallery');
          }
        } else if (mn && typeof isCanvasAudio === 'function' && isCanvasAudio(mn)) {
          const audioFiles = files.filter(isAudioFileObj);
          if (audioFiles.length > 1) {
            readDroppedAudioPlaylistToBlock(audioFiles, mn.id, mn.id);
          } else if (isAudioFileObj(file)) {
            readDroppedAudioToBlock(file, mn.id, mn.id);
          } else if (file.type && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result !== 'string') return;
              const clean = sanitizeImageSrc(reader.result);
              if (clean) updateCanvasMedia(mn.id, { coverSrc: clean });
            };
            reader.readAsDataURL(file);
          } else {
            toast('Drop an audio file or cover image');
          }
        } else {
          applyUploadedFileToCanvasMedia(file, { targetNodeId: mediaNodeEl.dataset.id });
        }
      }
      return;
    }
    if (dropZone.hasAttribute('data-cw-img-drop')) {
      readDroppedImageToBlock(file, dropZone.dataset.blkNode, dropZone.dataset.blkId, dropZone.dataset.blkField || 'posterSrc');
      return;
    }
    const audBlk = dropZone.closest('.card-media-block[data-custom-kind="audio"]');
    if (audBlk) {
      if (isAudioFileObj(file)) {
        readDroppedAudioToBlock(file, audBlk.dataset.customNode, audBlk.dataset.customBlock);
      } else if (file.type && file.type.startsWith('image/')) {
        readDroppedImageToBlock(file, audBlk.dataset.customNode, audBlk.dataset.customBlock, 'coverSrc');
      } else {
        toast('Drop an audio file or cover image');
      }
      return;
    }
    const imgBlk = dropZone.closest('.card-media-block[data-custom-kind="image"]');
    if (imgBlk) {
      if (file.type && file.type.startsWith('image/')) {
        readDroppedImageToBlock(file, imgBlk.dataset.customNode, imgBlk.dataset.customBlock, 'src');
      } else if (file.type && file.type.startsWith('video/')) {
        const hostCard = imgBlk.closest('.node');
        if (hostCard) insertUploadedFilesIntoCard(files, hostCard.dataset.id, -1);
      } else {
        toast('Drop an image or video file');
      }
      return;
    }
    const vidBlk = dropZone.closest('.card-media-block[data-custom-kind="video"]');
    if (vidBlk) {
      if (file.type && file.type.startsWith('video/')) {
        readDroppedVideoToBlock(file, vidBlk.dataset.customNode, vidBlk.dataset.customBlock);
      } else if (file.type && file.type.startsWith('image/')) {
        const hostCard = vidBlk.closest('.node');
        if (hostCard) insertUploadedFilesIntoCard(files, hostCard.dataset.id, -1);
      } else {
        toast('Drop a video or image file');
      }
      return;
    }
  }

  if (cardEl && cardEl.dataset.id) {
    const mediaFiles = files.filter(f => f && (isAudioFileObj(f) || (f.type && (f.type.startsWith('image/') || f.type.startsWith('video/')))));
    if (!mediaFiles.length) {
      toast('Drop an image, video, or audio file (PNG, JPG, WebP, MP4, MP3, WAV)');
      return;
    }
    const firstKind = isAudioFileObj(mediaFiles[0]) ? 'audio' : (mediaFiles[0].type.startsWith('video/') ? 'video' : 'image');
    const anchorSpec = { kind: 'custom-block', blockKind: firstKind };
    const dropIndex = typeof libraryDropAnchor === 'function'
      ? libraryDropAnchor(cardEl, e.clientY, anchorSpec, {}, e.clientX)
      : -1;
    insertUploadedFilesIntoCard(mediaFiles, cardEl.dataset.id, dropIndex);
  }
});

$('#viewport')?.addEventListener('dragover', e => {
  clearCardFileDropHighlights();
  if (!isFreeformMode() || (typeof pageReadingMode !== 'undefined' && pageReadingMode)) return;
  if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
  e.preventDefault();
});

$('#viewport')?.addEventListener('drop', e => {
  if (!isFreeformMode() || (typeof pageReadingMode !== 'undefined' && pageReadingMode)) return;
  const files = Array.from(e.dataTransfer?.files || []).filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'));
  if (!files.length) return;
  e.preventDefault();
  const world = screenToWorld(e.clientX, e.clientY);
  const hitCtr = typeof findFreeformContainerAt === 'function' ? findFreeformContainerAt(world.x, world.y) : null;
  files.forEach((file, idx) => {
    const isVid = file.type.startsWith('video/');
    const xOff = isVid ? 190 : 170;
    const yOff = 110;
    const wx = Math.round(world.x - xOff + idx * 24);
    const wy = Math.round(world.y - yOff + idx * 24);
    if (hitCtr) {
      const cp = positions[hitCtr.id];
      applyUploadedFileToCanvasMedia(file, {
        worldX: wx,
        worldY: wy,
        parentId: hitCtr.id,
        relX: cp ? Math.round(wx - cp.x) : undefined,
        relY: cp ? Math.round(wy - cp.y) : undefined,
        ensureVisible: false
      });
    } else {
      applyUploadedFileToCanvasMedia(file, { worldX: wx, worldY: wy, ensureVisible: false });
    }
  });
});

document.addEventListener('paste', e => {
  if (!isFreeformMode() || (typeof pageReadingMode !== 'undefined' && pageReadingMode)) return;
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
  const active = document.activeElement;
  if (active && active.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (editingNodeId || editingNoteId || editingMediaCaptionId) return;

  const selGal = typeof selectedId !== 'undefined' && selectedId ? node(selectedId) : null;
  const isGalTarget = selGal && typeof isCanvasGallery === 'function' && isCanvasGallery(selGal);

  const files = Array.from(e.clipboardData?.files || []).filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'));
  if (files.length) {
    e.preventDefault();
    const imgFiles = files.filter(f => f.type.startsWith('image/'));
    if (isGalTarget && imgFiles.length) {
      addImageFilesToGalleryNode(selGal.id, imgFiles);
    } else {
      files.forEach((file, idx) => applyUploadedFileToCanvasMedia(file, idx === 0 ? {} : { cascadeIfOverlap: true }));
    }
    return;
  }
  const txt = (e.clipboardData?.getData('text/plain') || '').trim();
  if (txt && /^https?:\/\//i.test(txt) && !/\s/.test(txt)) {
    if (isGalTarget && isLikelyImageUrl(txt)) {
      e.preventDefault();
      insertCanvasMediaFromUrl(txt, { targetNodeId: selGal.id });
    } else if (isLikelyVideoUrl(txt) || /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(txt)) {
      e.preventDefault();
      insertCanvasMediaFromUrl(txt);
    }
  }
});

$('#nodes').addEventListener('keydown', e => {
  const cmInp = e.target.closest('[data-cm-url-input]');
  if (cmInp) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const btn = cmInp.closest('.cm-url-form')?.querySelector('[data-cm-act="url"]');
      if (btn) btn.click();
    }
    return;
  }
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
      const m = !e.isComposing && blk.kind === 'textbox' && (!blk.paragraph || !blk.lineType || blk.lineType === 'text')
        ? matchMarkdownListPrefix(tbEl.textContent)
        : null;
      if (m) {
        const prevCaret = getCaretOffset(tbEl);
        stripPrefixFromEditorHtml(tbEl, m.prefixLen);
        startBulletAt(tbEl, Math.max(0, prevCaret - m.prefixLen), m.type, m.done);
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

  const ccDiv = e.target.closest('[data-cc-divider]');
  if (ccDiv) {
    e.preventDefault();
    e.stopPropagation();
    const ctrId = ccDiv.dataset.ccDivider;
    const ctr = node(ctrId);
    const ctrPos = positions[ctrId];
    const rowLayout = ccDiv.dataset.rowLayout || 'grid';
    const colIdx = Number(ccDiv.dataset.colIdx);
    if (!ctr || !isCanvasContainer(ctr) || !ctrPos) return;
    if (rowLayout === 'grid') {
      const bandIdx = Number(ccDiv.dataset.bandIdx || 0);
      const colBands = (ctrPos.gridMeta && Array.isArray(ctrPos.gridMeta.bands))
        ? ctrPos.gridMeta.bands.filter(b => b.kind === 'cols')
        : [];
      const band = colBands.find(b => Number(b.colBandIdx) === bandIdx);
      if (!band || !Array.isArray(band.colWidths) || colIdx < 0 || colIdx >= band.colCount - 1) return;
      const bandItemIds = band.cols.flat().map(it => it.id);
      ccDiv.classList.add('is-resizing');
      document.body.classList.add('ls-cursor-col-resize');
      ccDividerDrag = {
        mode: 'grid',
        ctrId,
        ctr,
        ccDiv,
        bandIdx,
        colIdx,
        colCount: band.colCount,
        bandItemIds,
        startX: e.clientX,
        origWeights: band.colWidths.slice(),
        originalNodes: structuredClone(nodes),
        originalSettings: structuredClone(settings),
        changed: false
      };
      return;
    } else if (rowLayout === 'row' || rowLayout === 'split') {
      const kids = children(ctrId);
      const kL = kids[colIdx];
      const kR = kids[colIdx + 1];
      if (!kL || !kR) return;
      const pL = positions[kL.id];
      const pR = positions[kR.id];
      const origWL = pL ? pL.width : 220;
      const origWR = pR ? pR.width : 220;
      ccDiv.classList.add('is-resizing');
      document.body.classList.add('ls-cursor-col-resize');
      ccDividerDrag = {
        mode: 'row',
        ctrId,
        ctr,
        ccDiv,
        colIdx,
        leftId: kL.id,
        rightId: kR.id,
        hadCustomHeightL: Boolean(kL.style && kL.style.customHeight),
        hadCustomHeightR: Boolean(kR.style && kR.style.customHeight),
        startX: e.clientX,
        origWL,
        origWR,
        originalNodes: structuredClone(nodes),
        originalSettings: structuredClone(settings),
        changed: false
      };
      return;
    }
  }

  const ctrRes = e.target.closest('[data-ctr-resize]');
  if (ctrRes) {
    e.preventDefault();
    e.stopPropagation();
    const dir = ctrRes.dataset.ctrResize;
    const blockId = ctrRes.dataset.ctrId;
    const nodeId = ctrRes.dataset.ctrNode;
    const target = node(nodeId);
    const blk = target && Array.isArray(target.blocks) ? target.blocks.find(b => b.id === blockId) : null;
    const ctrEl = ctrRes.closest('.card-container-block');
    const cardEl = ctrRes.closest('.node');
    if (!target || !blk || !ctrEl || !cardEl) return;
    if (isBlockLockedByContainer(target, blockId, true)) return;
    const scale = Math.max(0.25, pan.scale);
    const ctrRect = ctrEl.getBoundingClientRect();
    const parentEl = ctrEl.parentElement;
    const parentRect = parentEl ? parentEl.getBoundingClientRect() : ctrRect;
    const inFlexCol = Boolean(ctrEl.closest('.card-row-col, .card-container-body.flow-horizontal'));
    const cardPos = positions[nodeId];
    const origCardW = (target.style && target.style.customWidth) || (cardPos ? cardPos.width : Math.round(cardEl.offsetWidth || 240));
    const maxInnerW = Math.max(80, Math.round(parentRect.width / scale));
    const origW = Math.round(blk.width || (ctrRect.width / scale));
    const origH = Math.round(blk.height || (ctrRect.height / scale));
    const cursorCls = dir === 's' ? 'ls-cursor-ns-resize' : (dir === 'e' ? 'ls-cursor-ew-resize' : 'ls-cursor-nwse-resize');
    ctrEl.classList.add('is-ctr-resizing');
    document.body.classList.add(cursorCls);
    ctrResizeDrag = {
      nodeId,
      blockId,
      dir,
      cursorCls,
      target,
      blk,
      ctrEl,
      cardEl,
      startX: e.clientX,
      startY: e.clientY,
      origW,
      origH,
      origCardW,
      maxInnerW,
      inFlexCol,
      cardExpanded: false,
      wasStructSelected: Boolean(selectedStructTarget && selectedStructTarget.nodeId === nodeId && selectedStructTarget.blockIds.includes(blockId)),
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
      origH: blk.height || (blk.kind === 'video' ? 132 : (blk.kind === 'image' ? 114 : (blk.kind === 'audio' ? 108 : 48))),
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
    wrap.querySelectorAll('[data-table-cell][contenteditable="true"], [data-tbl-cell-text][contenteditable="true"]').forEach(c => {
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
  const textTarget = cell.querySelector('[data-tbl-cell-text]') || cell;
  tableCtrl.sel = { type: 'range', r0: r, c0: c, r1: r, c1: c };
  tableCtrl.editCell = { r, c };
  textTarget.setAttribute('contenteditable', 'true');
  textTarget.classList.add('ls-tbl-cell-editing');
  if (seedChar) {
    textTarget.textContent = seedChar;
    const target = node(wrap.dataset.miniTable);
    const tbl = getNodeTableByKey(target, wrap.dataset.tableKey || 'table');
    if (tbl && tbl.rows[r]) {
      tbl.rows[r][c] = seedChar;
      persist();
    }
    focusEditable(textTarget, false);
  } else {
    focusEditable(textTarget, true);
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
      origH: Math.round(tr.getBoundingClientRect().height / Math.max(0.25, pan.scale)),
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

  // 5. Ignore cell range selection when clicking inside an embedded cell media container item
  if (e.target.closest('.tbl-cell-item, [data-tbl-item-chrome], [data-tbl-item-act], [data-tbl-item-drag], [data-stop-tbl-select]')) {
    return;
  }

  // 6. Cell Pointerdown inside an ENTERED table -> click selects cell, drag selects multi-cell range!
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
  const ccDiv = e.target.closest('[data-cc-divider]');
  if (ccDiv) {
    e.stopPropagation();
    e.preventDefault();
    const ctrId = ccDiv.dataset.ccDivider;
    const ctr = node(ctrId);
    if (!ctr || !isCanvasContainer(ctr)) return;
    const rowLayout = ccDiv.dataset.rowLayout || 'grid';
    if (rowLayout === 'grid') {
      const bandIdx = String(Number(ccDiv.dataset.bandIdx || 0));
      if (ctr.container?.colWeights?.[bandIdx]) {
        pushHistory();
        delete ctr.container.colWeights[bandIdx];
        if (!Object.keys(ctr.container.colWeights).length) delete ctr.container.colWeights;
        ctr.container = normalizeCanvasContainerConfig(ctr.container);
        children(ctrId).forEach(ch => { delete measuredHeights[ch.id]; });
        layout();
        persist();
        render();
      }
    } else if (rowLayout === 'row' || rowLayout === 'split') {
      const colIdx = Number(ccDiv.dataset.colIdx);
      const kids = children(ctrId);
      const kL = kids[colIdx];
      const kR = kids[colIdx + 1];
      if ((kL?.style?.customWidth) || (kR?.style?.customWidth)) {
        pushHistory();
        if (kL?.style) { delete kL.style.customWidth; delete measuredHeights[kL.id]; }
        if (kR?.style) { delete kR.style.customWidth; delete measuredHeights[kR.id]; }
        layout();
        persist();
        render();
      }
    }
    return;
  }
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
  if (cell && !e.target.closest('.tbl-cell-item, [data-tbl-item-chrome], [data-audio-title], [data-audio-artist], [data-audio-act]')) {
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
  if (e.target.closest('.tbl-cell-item, [data-tbl-item-chrome]')) return;
  const textTarget = cell.querySelector('[data-tbl-cell-text]') || cell;
  const target = node(cell.dataset.tableCell);
  const tbl = getNodeTableByKey(target, cell.dataset.tableKey || 'table');
  const r = Number(cell.dataset.row);
  const c = Number(cell.dataset.col);
  if (tbl && tbl.rows[r]) {
    const nextText = String(textTarget.textContent || '');
    tbl.rows[r][c] = nextText;
    if (textTarget !== cell) textTarget.classList.toggle('is-empty', !nextText.trim());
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

  if (ccDividerDrag) {
    const st = ccDividerDrag;
    const scale = Math.max(0.25, pan.scale || 1);
    const dxWorld = (e.clientX - st.startX) / scale;
    if (st.mode === 'grid') {
      const pairSum = st.origWeights[st.colIdx] + st.origWeights[st.colIdx + 1];
      const minW = Math.min(pairSum * 0.42, st.colCount >= 4 ? 110 : 140);
      const nextL = Math.max(minW, Math.min(pairSum - minW, st.origWeights[st.colIdx] + dxWorld));
      const nextR = pairSum - nextL;
      const weights = st.origWeights.slice();
      weights[st.colIdx] = Math.round(nextL * 10) / 10;
      weights[st.colIdx + 1] = Math.round(nextR * 10) / 10;
      st.ctr.container = st.ctr.container || normalizeCanvasContainerConfig({});
      st.ctr.container.colWeights = st.ctr.container.colWeights || {};
      st.ctr.container.colWeights[String(st.bandIdx)] = weights;
      st.changed = true;
      layout();
      // Remeasure affected plain text cards (including nested descendants inside containers) so wrapping heights adjust seamlessly during column resize
      const toMeasure = [];
      const seenMeasure = new Set();
      const collectMeasure = (id) => {
        if (!id || seenMeasure.has(id)) return;
        seenMeasure.add(id);
        const kn = node(id);
        if (!kn) return;
        if (isCanvasContainer(kn)) {
          for (const ch of nodes) {
            if (ch.parent === id) collectMeasure(ch.id);
          }
          return;
        }
        if (isCanvasMedia(kn)) return;
        toMeasure.push(id);
      };
      for (const itemId of st.bandItemIds) collectMeasure(itemId);
      for (let mp = 0; mp < 2; mp++) {
        for (const itemId of toMeasure) {
          const kn = node(itemId);
          const kp = positions[itemId];
          if (!kn || !kp) continue;
          const kel = document.querySelector(`#nodes .node[data-id="${CSS.escape(itemId)}"]`);
          if (kel) {
            kel.style.width = `${kp.width}px`;
            const floorH = kn.style && kn.style.customHeight ? kn.style.customHeight : 0;
            kel.style.minHeight = floorH ? `${floorH}px` : '0px';
            const h = Math.ceil(kel.offsetHeight || 0);
            if (h > 0) measuredHeights[itemId] = h;
          }
        }
        layout();
      }
      syncLiveCCDividerDOM(st.ctrId);
    } else if (st.mode === 'row') {
      const kL = node(st.leftId);
      const kR = node(st.rightId);
      if (!kL || !kR) return;
      const pairSum = st.origWL + st.origWR;
      const minW = Math.min(pairSum * 0.42, 140);
      const nextL = Math.round(Math.max(minW, Math.min(pairSum - minW, st.origWL + dxWorld)));
      const nextR = Math.round(pairSum - nextL);
      kL.style = kL.style || {};
      kR.style = kR.style || {};
      kL.style.customWidth = nextL;
      kR.style.customWidth = nextR;
      if (isCanvasMedia(kL) && !st.hadCustomHeightL) delete kL.style.customHeight;
      if (isCanvasMedia(kR) && !st.hadCustomHeightR) delete kR.style.customHeight;
      st.changed = true;
      layout();
      const rowToMeasure = [];
      const rowSeen = new Set();
      const collectRowMeasure = (id) => {
        if (!id || rowSeen.has(id)) return;
        rowSeen.add(id);
        const kn = node(id);
        if (!kn) return;
        if (isCanvasContainer(kn)) {
          for (const ch of nodes) {
            if (ch.parent === id) collectRowMeasure(ch.id);
          }
          return;
        }
        if (isCanvasMedia(kn)) return;
        rowToMeasure.push(id);
      };
      collectRowMeasure(st.leftId);
      collectRowMeasure(st.rightId);
      for (let mp = 0; mp < 2; mp++) {
        for (const itemId of rowToMeasure) {
          const kn = node(itemId);
          const kp = positions[itemId];
          if (!kn || !kp) continue;
          const kel = document.querySelector(`#nodes .node[data-id="${CSS.escape(itemId)}"]`);
          if (kel) {
            kel.style.width = `${kp.width}px`;
            const floorH = kn.style && kn.style.customHeight ? kn.style.customHeight : 0;
            kel.style.minHeight = floorH ? `${floorH}px` : '0px';
            const h = Math.ceil(kel.offsetHeight || 0);
            if (h > 0) measuredHeights[itemId] = h;
          }
        }
        layout();
      }
      syncLiveCCDividerDOM(st.ctrId);
    }
    return;
  }

  if (mediaResizeDrag) {
    const st = mediaResizeDrag;
    const dy = (e.clientY - st.startY) / Math.max(0.25, pan.scale);
    const minH = st.blk.kind === 'heading' ? 28 : ((st.blk.kind === 'textbox' || st.blk.textBox) ? 34 : (st.blk.kind === 'audio' ? 88 : 56));
    const maxH = st.blk.kind === 'audio' ? 220 : 340;
    const nextH = Math.max(minH, Math.min(maxH, Math.round(st.origH + dy)));
    st.blk.height = nextH;
    st.changed = true;
    st.blockWrap.style.setProperty((st.blk.kind === 'textbox' || st.blk.textBox || st.blk.kind === 'heading') ? '--tb-h' : '--media-h', `${nextH}px`);
    if (st.cardEl) syncLiveEditingCard(st.cardEl);
    return;
  }

  if (ctrResizeDrag) {
    const st = ctrResizeDrag;
    const scale = Math.max(0.25, pan.scale);
    if (st.dir === 's' || st.dir === 'se') {
      const dy = (e.clientY - st.startY) / scale;
      const nextH = Math.max(44, Math.min(600, Math.round(st.origH + dy)));
      st.blk.height = nextH;
      st.ctrEl.classList.add('has-custom-h');
      st.ctrEl.style.setProperty('--ctr-h', `${nextH}px`);
      st.changed = true;
    }
    if (st.dir === 'e' || st.dir === 'se') {
      const dx = (e.clientX - st.startX) / scale;
      const desiredW = Math.max(80, Math.min(540, Math.round(st.origW + dx)));
      if (!st.inFlexCol && desiredW > st.maxInnerW) {
        const extra = desiredW - st.maxInnerW;
        const nextCardW = Math.max(st.origCardW, Math.min(560, Math.round(st.origCardW + extra)));
        st.target.style = st.target.style || {};
        st.target.style.customWidth = nextCardW;
        st.cardExpanded = true;
        st.blk.width = Math.min(540, Math.max(80, Math.round(st.maxInnerW + (nextCardW - st.origCardW))));
      } else {
        st.blk.width = Math.min(st.maxInnerW, desiredW);
      }
      st.ctrEl.classList.add('has-custom-w');
      st.ctrEl.style.setProperty('--ctr-w', `${st.blk.width}px`);
      st.changed = true;
    }
    if (st.cardExpanded) {
      delete measuredHeights[st.nodeId];
      layout();
      syncLiveResizeDOM(st.nodeId);
    } else if (st.cardEl) {
      syncLiveEditingCard(st.cardEl);
    }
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
      const dy = (e.clientY - g.startY) / Math.max(0.25, pan.scale);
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
      } else if (st.spec && st.spec.kind === 'widget-color') {
        g.className = 'lib-drag-ghost';
        const dotStyle = st.spec.value
          ? `background:${escapeHTML(st.spec.value)};`
          : 'background:linear-gradient(135deg,#ffffff 48%,#0f1115 52%);';
        g.innerHTML = `<span class="el-ghost-swatch" style="${dotStyle}"></span><span>${escapeHTML(st.spec.label || 'Widget accent')}</span>`;
      } else if (st.spec && st.spec.kind === 'icon' && st.spec.value && st.spec.value !== 'none' && typeof cardIconSVG === 'function') {
        g.className = 'lib-drag-ghost';
        const icoSvg = cardIconSVG(st.spec.value, st.spec.iconStyle || 'line');
        g.innerHTML = `<span class="el-ghost-icon">${icoSvg}</span><span>${escapeHTML(st.spec.label || 'Icon')}</span>`;
      } else {
        g.className = 'lib-drag-ghost';
        g.textContent = st.spec.label || 'Element';
      }
      document.body.appendChild(g);
      st.ghost = g;
    }
    if (st.active && st.ghost) {
      st.lastClientX = e.clientX;
      st.lastClientY = e.clientY;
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
  if (ccDividerDrag) {
    const st = ccDividerDrag;
    ccDividerDrag = null;
    if (st.ccDiv) st.ccDiv.classList.remove('is-resizing');
    document.body.classList.remove('ls-cursor-col-resize');
    if (st.changed) {
      pushHistory({ nodes: st.originalNodes, settings: st.originalSettings });
      if (st.mode === 'grid' && st.ctr?.container) {
        st.ctr.container = normalizeCanvasContainerConfig(st.ctr.container);
      }
      layout();
      persist();
      render();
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
  if (ctrResizeDrag) {
    const st = ctrResizeDrag;
    ctrResizeDrag = null;
    if (st.ctrEl) st.ctrEl.classList.remove('is-ctr-resizing');
    document.body.classList.remove('ls-cursor-ns-resize', 'ls-cursor-ew-resize', 'ls-cursor-nwse-resize');
    if (st.changed) {
      pushHistory({ nodes: st.originalNodes, settings: st.originalSettings });
      delete measuredHeights[st.nodeId];
      layout();
      persist();
      render();
      if (st.wasStructSelected && typeof selectStructuralTarget === 'function') {
        selectStructuralTarget(st.nodeId, [st.blockId], 'container');
      }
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
  const resizing = rowDividerDrag || ccDividerDrag || mediaResizeDrag || ctrResizeDrag;
  if (rowDividerDrag) {
    if (rowDividerDrag.rowDiv) rowDividerDrag.rowDiv.classList.remove('is-resizing');
    rowDividerDrag = null;
    document.body.classList.remove('ls-cursor-col-resize');
  }
  if (ccDividerDrag) {
    if (ccDividerDrag.ccDiv) ccDividerDrag.ccDiv.classList.remove('is-resizing');
    ccDividerDrag = null;
    document.body.classList.remove('ls-cursor-col-resize');
  }
  if (mediaResizeDrag) {
    mediaResizeDrag = null;
    document.body.classList.remove('ls-cursor-ns-resize');
  }
  if (ctrResizeDrag) {
    if (ctrResizeDrag.ctrEl) ctrResizeDrag.ctrEl.classList.remove('is-ctr-resizing');
    ctrResizeDrag = null;
    document.body.classList.remove('ls-cursor-ns-resize', 'ls-cursor-ew-resize', 'ls-cursor-nwse-resize');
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

let activeAttPopover = null;
function closeAttachmentPopover() {
  const pop = $('#att-quick-popover');
  if (pop) {
    pop.classList.remove('open');
    pop.hidden = true;
  }
  activeAttPopover = null;
}

function openAttachmentPopover(attEl) {
  const pop = $('#att-quick-popover');
  const cardEl = attEl?.closest('.node');
  if (!pop || !cardEl) return;
  const nodeId = cardEl.dataset.id;
  const target = node(nodeId);
  if (!target) return;
  const attId = attEl.dataset.attId;
  const blkEl = attEl.closest('[data-custom-block][data-custom-kind="attachment"], .card-inline-att');
  const blockId = blkEl ? (blkEl.dataset.customBlock || blkEl.closest('[data-inner-block]')?.dataset.innerBlock || null) : null;
  const isInlineBlock = Boolean(blockId);
  let att = null;
  if (isInlineBlock) {
    const blk = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === blockId) : null;
    att = blk?.attachment || null;
  } else {
    att = Array.isArray(target.attachments) ? target.attachments.find(a => a.id === attId) : null;
  }
  if (!att) return;

  const isFrame = Boolean(att.category === 'mount' && typeof FRAME_MOUNT_TYPES !== 'undefined' && FRAME_MOUNT_TYPES.has(att.type));
  closeOverlays();
  activeAttPopover = { nodeId, attId, blockId, isInlineBlock };
  const toggleBtn = $('#btn-att-toggle-place');
  if (toggleBtn) {
    toggleBtn.hidden = isFrame;
    toggleBtn.textContent = isInlineBlock ? 'Move to Edge' : 'Move Inline';
  }
  pop.hidden = false;
  pop.classList.add('open');
  if (typeof positionPopoverClamped === 'function') {
    positionPopoverClamped(pop, attEl, { gap: 8 });
  }
}

const attQuickPopEl = $('#att-quick-popover');
if (attQuickPopEl) {
  attQuickPopEl.addEventListener('click', e => {
    e.stopPropagation();
    const btn = e.target.closest('[data-att-act]');
    if (!btn || !activeAttPopover) return;
    const { nodeId, attId, blockId, isInlineBlock } = activeAttPopover;
    const act = btn.dataset.attAct;
    if (act === 'color-sim') {
      const anchorRectEl = document.querySelector(`.card-att[data-att-id="${CSS.escape(attId)}"]`) || attQuickPopEl;
      closeAttachmentPopover();
      if (window.ColorStudio) {
        window.ColorStudio.openForAttachment(nodeId, attId, blockId, isInlineBlock, anchorRectEl);
      }
      return;
    }
    closeAttachmentPopover();
    if (act === 'toggle-place') {
      if (typeof toggleAttachmentPlacement === 'function') {
        toggleAttachmentPlacement(nodeId, isInlineBlock ? blockId : attId);
      }
    } else if (act === 'remove') {
      if (isInlineBlock) {
        const target = node(nodeId);
        if (target && Array.isArray(target.blocks)) {
          const idx = target.blocks.findIndex(b => b.id === blockId);
          if (idx >= 0) {
            pushHistory();
            target.blocks.splice(idx, 1);
            if (typeof detachBlockFromContainersAndRows === 'function') detachBlockFromContainersAndRows(target, blockId);
            if (Array.isArray(target.blockOrder)) target.blockOrder = target.blockOrder.filter(k => k !== blockId);
            if (!target.blocks.length) delete target.blocks;
            delete measuredHeights[target.id];
            layout();
            persist();
            render();
          }
        }
      } else if (typeof removeNodeAttachment === 'function') {
        removeNodeAttachment(nodeId, attId);
      }
    }
  });
}

// =============================================================================
// Scrollable Page Spring Scroll & Monolearn Dynamic Scroll Choreography Engine
// =============================================================================
const pageScrollState = {
  targetY: 0,
  initialized: false,
  scrollRaf: 0,
  choreoRaf: 0,
  bandProgress: {},
  activeBandIdx: -1,
  bandSig: '',
  scrollbarDrag: null
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function piecewiseLinear(t, stops, values) {
  if (t <= stops[0]) return values[0];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i]) {
      const span = stops[i] - stops[i - 1];
      const u = span > 0 ? (t - stops[i - 1]) / span : 0;
      return values[i - 1] + (values[i] - values[i - 1]) * u;
    }
  }
  return values[values.length - 1];
}

function syncPageScrollTarget(y) {
  pageScrollState.targetY = Number(y) || 0;
  pageScrollState.initialized = true;
}

function startPageScrollSpring() {
  if (pageScrollState.scrollRaf) return;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    pan.y = pageScrollState.targetY;
    updateStageTransform();
    return;
  }
  function tick() {
    pageScrollState.scrollRaf = 0;
    if (!(typeof isPageMode === 'function' && isPageMode())) return;
    const diff = pageScrollState.targetY - pan.y;
    if (Math.abs(diff) <= 0.45) {
      pan.y = pageScrollState.targetY;
      updateStageTransform();
      return;
    }
    pan.y += diff * 0.24;
    updateStageTransform();
    pageScrollState.scrollRaf = requestAnimationFrame(tick);
  }
  pageScrollState.scrollRaf = requestAnimationFrame(tick);
}

function scrollPageByViewport(fraction) {
  if (!(typeof isPageMode === 'function' && isPageMode()) || typeof getPageScrollBounds !== 'function') return;
  const b = getPageScrollBounds();
  if (!b) return;
  if (!pageScrollState.initialized) syncPageScrollTarget(pan.y);
  pageScrollState.targetY = Math.max(b.minPanY, Math.min(b.maxPanY, pageScrollState.targetY + b.vh * fraction));
  startPageScrollSpring();
}

function scrollPageToFraction(f) {
  if (!(typeof isPageMode === 'function' && isPageMode()) || typeof getPageScrollBounds !== 'function') return;
  const b = getPageScrollBounds();
  if (!b) return;
  pageScrollState.targetY = b.maxPanY - clamp01(f) * b.scrollableDist;
  pageScrollState.initialized = true;
  startPageScrollSpring();
}

function getPageBands() {
  if (!(typeof isPageMode === 'function' && isPageMode())) return [];
  const root = typeof getPageRoot === 'function' ? getPageRoot() : null;
  const rootPos = root && positions[root.id];
  if (!root || !rootPos || !rootPos.gridMeta || !Array.isArray(rootPos.gridMeta.bands)) return [];
  const kids = children(root.id);
  const out = [];
  rootPos.gridMeta.bands.forEach((b, idx) => {
    const startIdx = Number.isInteger(b.startIdx) ? b.startIdx : 0;
    const endIdx = Number.isInteger(b.endIdx) ? b.endIdx : kids.length;
    const bandKids = kids.slice(startIdx, endIdx);
    const allIds = [];
    bandKids.forEach(k => {
      allIds.push(k.id);
      descendants(k.id).forEach(d => {
        if (!isPageRoot(d)) allIds.push(d.id);
      });
    });
    const topLocalY = b.topY !== undefined ? b.topY : (b.oy || 0);
    const bottomLocalY = b.bottomY !== undefined ? b.bottomY : (topLocalY + (b.height || 0));
    const topY = rootPos.y + topLocalY;
    const bottomY = rootPos.y + bottomLocalY;
    const titled = bandKids.find(k => String(k.title || '').trim()) || bandKids[0];
    const rawTitle = titled && String(titled.title || '').trim() ? String(titled.title).trim() : `Section ${idx + 1}`;
    const cleanTitle = rawTitle.replace(/^\d{1,2}[.)]\s+/, '').trim() || rawTitle;
    out.push({
      idx,
      number: String(idx + 1).padStart(2, '0'),
      kind: b.kind || 'cols',
      title: rawTitle,
      cleanTitle,
      topLocalY,
      bottomLocalY,
      topY,
      bottomY,
      height: Math.max(48, bottomY - topY),
      nodeIds: bandKids.map(k => k.id),
      allIds
    });
  });
  return out;
}

function scrollPageToBand(bandIdx) {
  if (!(typeof isPageMode === 'function' && isPageMode()) || typeof getPageScrollBounds !== 'function') return;
  const b = getPageScrollBounds();
  const bands = getPageBands();
  const band = bands[bandIdx];
  if (!b || !band) return;
  const targetTopOffset = (typeof pageReadingMode !== 'undefined' && pageReadingMode) ? 104 : 92;
  const s = b.scale || 1;
  const nextY = targetTopOffset - band.topY * s;
  pageScrollState.targetY = Math.max(b.minPanY, Math.min(b.maxPanY, nextY));
  pageScrollState.initialized = true;
  startPageScrollSpring();
}

function renderPageScrollRail() {
  const rail = $('#page-scroll-rail');
  if (!rail) return;
  const bands = getPageBands();
  const sig = bands.map(b => `${b.idx}:${b.cleanTitle}`).join('|');
  if (sig === pageScrollState.bandSig && rail.childElementCount > 0) return;
  pageScrollState.bandSig = sig;
  pageScrollState.activeBandIdx = -1;

  if (!bands.length) {
    rail.innerHTML = '';
    return;
  }

  rail.innerHTML = `
    <div class="psr-head">
      <div class="psr-head-row">
        <span class="psr-kicker">Page Sections</span>
        <span id="psr-overall-pct" class="psr-overall-pct">0%</span>
      </div>
      <div class="psr-overall-track">
        <div id="psr-overall-fill" class="psr-overall-fill"></div>
      </div>
    </div>
    <div class="psr-list">
      ${bands.map(b => `
        <button type="button" class="psr-item" data-psr-band="${b.idx}">
          <span class="psr-spine-col">
            <span class="psr-node">${b.number}</span>
            <span class="psr-seg-track" aria-hidden="true">
              <span class="psr-seg-fill" data-psr-seg-fill="${b.idx}"></span>
              <span class="psr-seg-bead" data-psr-seg-bead="${b.idx}"></span>
            </span>
          </span>
          <span class="psr-copy">
            <span class="psr-title">${escapeHTML(b.cleanTitle)}</span>
            <span class="psr-micro-track" aria-hidden="true">
              <span class="psr-micro-fill" data-psr-micro="${b.idx}"></span>
            </span>
          </span>
        </button>
      `).join('')}
    </div>
  `;
}

const pageScrollRailEl = $('#page-scroll-rail');
if (pageScrollRailEl) {
  pageScrollRailEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-psr-band]');
    if (!btn) return;
    scrollPageToBand(Number(btn.dataset.psrBand));
  });
}

const pageScrollbarEl = $('#page-scrollbar');
if (pageScrollbarEl) {
  pageScrollbarEl.addEventListener('pointerdown', e => {
    if (!(typeof isPageMode === 'function' && isPageMode()) || typeof getPageScrollBounds !== 'function') return;
    const b = getPageScrollBounds();
    if (!b || b.scrollableDist <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    const trackRect = pageScrollbarEl.getBoundingClientRect();
    const thumb = $('#page-scrollbar-thumb');
    const thumbH = thumb ? thumb.getBoundingClientRect().height : 48;
    const usableH = Math.max(1, trackRect.height - thumbH);
    const applyClickY = clientY => {
      const frac = clamp01((clientY - trackRect.top - thumbH / 2) / usableH);
      const nextY = b.maxPanY - frac * b.scrollableDist;
      pan.y = nextY;
      syncPageScrollTarget(nextY);
      updateStageTransform();
    };
    applyClickY(e.clientY);
    pageScrollbarEl.classList.add('is-dragging');
    pageScrollState.scrollbarDrag = {
      pointerId: e.pointerId,
      applyClickY
    };
  });
}

window.addEventListener('pointermove', e => {
  if (!pageScrollState.scrollbarDrag) return;
  pageScrollState.scrollbarDrag.applyClickY(e.clientY);
});

window.addEventListener('pointerup', () => {
  if (!pageScrollState.scrollbarDrag) return;
  pageScrollState.scrollbarDrag = null;
  pageScrollbarEl?.classList.remove('is-dragging');
});

function updatePageScrollDynamics(immediate = false) {
  if (!(typeof isPageMode === 'function' && isPageMode()) || typeof getPageScrollBounds !== 'function') return;
  const b = getPageScrollBounds();
  if (!b) return;

  // 1. Update sleek vertical scrollbar thumb in both Edit & Read modes
  const bar = $('#page-scrollbar');
  const thumb = $('#page-scrollbar-thumb');
  const overall = b.scrollableDist > 0 ? clamp01((b.maxPanY - pan.y) / b.scrollableDist) : 0;
  if (bar && thumb) {
    const noScroll = b.scrollableDist <= 2;
    bar.classList.toggle('is-hidden', noScroll);
    if (!noScroll) {
      const trackH = Math.max(80, bar.clientHeight || (b.vh - 92));
      const totalContentH = b.pageH + b.topPad + b.bottomPad;
      const thumbH = Math.max(38, Math.min(trackH, Math.round((b.vh / Math.max(b.vh, totalContentH)) * trackH)));
      const thumbY = Math.round(overall * (trackH - thumbH));
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${thumbY}px, 0)`;
    }
  }

  const reading = typeof pageReadingMode !== 'undefined' && pageReadingMode;
  const nodeEls = {};
  $$('#nodes .node[data-id]').forEach(el => {
    nodeEls[el.dataset.id] = el;
  });

  if (!reading) {
    for (const [id, el] of Object.entries(nodeEls)) {
      const pos = positions[id];
      if (!pos) continue;
      if (el.style.opacity) el.style.opacity = '';
      el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    }
    return;
  }

  // 2. Top hairline progress & floating readout
  const pctStr = `${Math.round(overall * 100)}%`;
  const topFill = $('#page-read-progress-fill');
  if (topFill) topFill.style.transform = `scaleX(${overall.toFixed(4)})`;
  const pctEl = $('#page-read-pct');
  if (pctEl) pctEl.textContent = pctStr;
  const railPctEl = $('#psr-overall-pct');
  if (railPctEl) railPctEl.textContent = pctStr;
  const railFillEl = $('#psr-overall-fill');
  if (railFillEl) railFillEl.style.transform = `scaleX(${overall.toFixed(4)})`;

  // 3. Monolearn continuous scroll choreography across sections
  const bands = getPageBands();
  if (!bands.length) return;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = b.scale || 1;
  const focusY = (-pan.y + b.vh * 0.28) / s;
  let activeIdx = 0;
  if (overall <= 0.025) {
    activeIdx = 0;
  } else if (overall >= 0.985) {
    activeIdx = bands.length - 1;
  } else {
    for (let i = 0; i < bands.length; i++) {
      if (bands[i].topY <= focusY) activeIdx = i;
    }
  }

  let needsMoreFrames = false;
  bands.forEach((band, bi) => {
    const screenTop = band.topY * s + pan.y;
    const bandScaledH = band.height * s;
    const rawP = clamp01((b.vh - screenTop) / (b.vh + bandScaledH));
    const prevP = pageScrollState.bandProgress[bi];
    let p;
    if (immediate || reducedMotion || prevP === undefined) {
      p = rawP;
    } else {
      const diff = rawP - prevP;
      if (Math.abs(diff) > 0.002) {
        p = prevP + diff * 0.32;
        needsMoreFrames = true;
      } else {
        p = rawP;
      }
    }
    pageScrollState.bandProgress[bi] = p;

    // Monolearn architectural hairline rule draw across gap
    if (bi > 0) {
      const divFill = document.querySelector(`[data-choreo-div="${bi}"]`);
      if (divFill) {
        const divScale = reducedMotion ? 1 : (0.08 + clamp01((p - 0.02) / 0.24) * 0.92);
        divFill.style.transform = `scaleX(${divScale.toFixed(4)})`;
      }
    }

    // Monolearn layered spatial entrance + exit choreography
    let ty = 0, sc = 1, op = 1;
    if (!reducedMotion && !(overall <= 0.02 && bi === 0)) {
      ty = piecewiseLinear(p, [0, 0.26, 0.74, 1], [24, 0, 0, -14]);
      op = piecewiseLinear(p, [0, 0.14, 0.85, 1], [0.46, 1, 1, 0.74]);
      if (band.kind === 'full' && band.allIds.length === 1) {
        sc = piecewiseLinear(p, [0, 0.24, 0.76, 1], [0.985, 1, 1, 0.99]);
      }
    }

    band.allIds.forEach(nid => {
      const el = nodeEls[nid];
      const pos = positions[nid];
      if (!el || !pos) return;
      if (reducedMotion) {
        el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        el.style.opacity = '';
      } else {
        // Subtle vertical column stagger inside 2-col bands while keeping left/right margins razor-aligned
        const stagger = (band.kind === 'cols' && pos.x > 300) ? 1.28 : 1;
        const itemTy = ty * stagger;
        const scalePart = sc !== 1 ? ` scale(${sc.toFixed(4)})` : '';
        el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${(pos.y + itemTy).toFixed(2)}px, 0)${scalePart}`;
        el.style.opacity = op.toFixed(3);
      }
    });

    // Spine rail segment & micro fill
    const itemEl = document.querySelector(`.psr-item[data-psr-band="${bi}"]`);
    if (itemEl) {
      const isAct = bi === activeIdx;
      const isPassed = bi < activeIdx;
      itemEl.classList.toggle('is-active', isAct);
      itemEl.classList.toggle('is-passed', isPassed);

      const bandWindowP = clamp01(((-pan.y + b.vh * 0.38) / s - band.topY) / Math.max(80, band.height));
      const segFill = itemEl.querySelector(`[data-psr-seg-fill="${bi}"]`);
      if (segFill) {
        const segScale = isPassed ? 1 : (isAct ? bandWindowP : 0);
        segFill.style.transform = `scaleY(${segScale.toFixed(4)})`;
      }
      const bead = itemEl.querySelector(`[data-psr-seg-bead="${bi}"]`);
      const track = itemEl.querySelector('.psr-seg-track');
      if (bead && track) {
        const trackH = track.clientHeight || 22;
        bead.style.transform = `translate3d(0, ${(bandWindowP * trackH).toFixed(1)}px, 0)`;
      }
      const microFill = itemEl.querySelector(`[data-psr-micro="${bi}"]`);
      if (microFill) {
        microFill.style.transform = `scaleX(${(isAct ? bandWindowP : (isPassed ? 1 : 0)).toFixed(4)})`;
      }
    }
  });

  if (pageScrollState.activeBandIdx !== activeIdx) {
    pageScrollState.activeBandIdx = activeIdx;
    const actEl = document.querySelector(`.psr-item[data-psr-band="${activeIdx}"]`);
    if (actEl && actEl.scrollIntoView) {
      try {
        actEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch (_) {}
    }
  }

  if (needsMoreFrames && !pageScrollState.choreoRaf && typeof requestAnimationFrame === 'function') {
    pageScrollState.choreoRaf = requestAnimationFrame(() => {
      pageScrollState.choreoRaf = 0;
      updatePageScrollDynamics(false);
    });
  }
}

/* Exact Video Editor Controller: YouTube & Direct HTML5 Video, Unfold Trim Accordion, Surface Pickup, 4 L-Corners */
let beginVideoCornerResize = null;
let syncVideoEditors = null;

(function initExactVideoEditor() {
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const formatTime = n => {
    n = Math.max(0, Math.floor(n));
    return (n >= 3600
      ? Math.floor(n / 3600) + ':' + String(Math.floor(n / 60) % 60).padStart(2, '0')
      : Math.floor(n / 60)) + ':' + String(n % 60).padStart(2, '0');
  };
  const icons = {
    trim: '<path d="M10 3v18M10 6H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6M13 6h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6"/>',
    play: '<path d="m8 5 12 7-12 7z"/>',
    reset: '<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12 4 4L19 6"/>'
  };
  const iconSVG = name => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';

  let session = null;
  let cornerGesture = null;
  let apiPromise = null;
  const players = new Map();

  const editingAllowed = () => !(typeof pageReadingMode !== 'undefined' && pageReadingMode) && !document.body.classList.contains('is-page-reading');

  function videoURL(frame) {
    if (!frame || frame.tagName !== 'IFRAME') return null;
    try {
      const u = new URL(frame.src);
      return u.protocol === 'https:' && /^(www\.)?youtube(-nocookie)?\.com$/.test(u.hostname) && /^\/embed\/[\w-]{11}$/.test(u.pathname) ? u : null;
    } catch (_) {
      return null;
    }
  }

  function rangeOf(frame, n) {
    const u = videoURL(frame);
    const t = n?.media?.trim;
    const rawStart = Number(t?.start ?? u?.searchParams.get('start') ?? 0);
    const rawEnd = t ? t.end : u?.searchParams.get('end');
    return {
      start: Number.isFinite(rawStart) ? Math.max(0, Math.floor(rawStart)) : 0,
      end: rawEnd == null || rawEnd === '' || !Number.isFinite(Number(rawEnd)) ? null : Math.floor(Number(rawEnd))
    };
  }

  function applyTrimToFrame(frame, n) {
    const t = n?.media?.trim;
    if (!t) return;
    if (players.get(frame)?.liveTrim) return;
    if (frame.tagName === 'VIDEO') {
      const entry = players.get(frame);
      if (entry) entry.liveTrim = { start: t.start || 0, end: t.end ?? null };
      return;
    }
    const u = videoURL(frame);
    if (!u) return;
    const { start, end } = rangeOf(frame, n);
    if (start) u.searchParams.set('start', String(Math.floor(start)));
    else u.searchParams.delete('start');
    if (end != null && end > start) u.searchParams.set('end', String(Math.floor(end)));
    else u.searchParams.delete('end');
    if (frame.src !== u.href) frame.src = u.href;
  }

  function enableAPI(frame) {
    const u = videoURL(frame);
    if (!u) return;
    const origin = typeof location !== 'undefined' && /^https?:$/i.test(location.protocol) ? location.origin : '';
    if (!origin) return;
    if (u.searchParams.get('enablejsapi') !== '1' || u.searchParams.get('origin') !== origin) {
      u.searchParams.set('enablejsapi', '1');
      u.searchParams.set('origin', origin);
      frame.src = u.href;
    }
  }

  function loadAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      let count = 0;
      const timer = setInterval(() => {
        if (window.YT?.Player) {
          clearInterval(timer);
          resolve(window.YT);
        } else if (++count >= 100) {
          clearInterval(timer);
          reject(new Error('YouTube player API did not load'));
        }
      }, 100);
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.append(s);
      }
    }).catch(e => {
      apiPromise = null;
      throw e;
    });
    return apiPromise;
  }

  function connectDirectVideo(videoEl) {
    if (players.has(videoEl)) return players.get(videoEl).promise;
    const adapter = {
      getDuration: () => (Number.isFinite(videoEl.duration) ? videoEl.duration : 0),
      getCurrentTime: () => videoEl.currentTime || 0,
      seekTo: sec => {
        try { videoEl.currentTime = Math.max(0, Number(sec) || 0); } catch (_) {}
      },
      playVideo: () => videoEl.play().catch(() => {}),
      pauseVideo: () => { try { videoEl.pause(); } catch (_) {} },
      getPlayerState: () => (videoEl.paused || videoEl.ended ? 2 : 1)
    };
    const entry = { player: adapter, promise: null, liveTrim: null, rangeTimer: 0, wasPlaying: false };
    const onTimeUpdate = () => {
      if (!videoEl.isConnected) return;
      const t = entry.liveTrim;
      if (!t || session?.el?.contains(videoEl)) return;
      const playing = !videoEl.paused && !videoEl.ended;
      const wasPlaying = entry.wasPlaying;
      entry.wasPlaying = playing;
      const now = videoEl.currentTime || 0;
      if (playing) {
        if (now < (t.start || 0) - 0.35 || (!wasPlaying && t.end != null && now >= t.end)) {
          videoEl.currentTime = t.start || 0;
        } else if (t.end != null && now >= t.end) {
          videoEl.pause();
          entry.wasPlaying = false;
        }
      }
    };
    videoEl.addEventListener('timeupdate', onTimeUpdate);
    entry.cleanup = () => videoEl.removeEventListener('timeupdate', onTimeUpdate);
    entry.promise = new Promise((resolve, reject) => {
      if (!videoEl.isConnected) {
        reject(new Error('Player removed'));
        return;
      }
      if (videoEl.readyState >= 1 && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        resolve(adapter);
        return;
      }
      let settled = false;
      let probingInf = false;
      const finish = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        videoEl.removeEventListener('loadedmetadata', onMeta);
        videoEl.removeEventListener('durationchange', onMeta);
        videoEl.removeEventListener('timeupdate', onProbeTime);
        videoEl.removeEventListener('error', onErr);
        if (probingInf) {
          try { videoEl.currentTime = 0; } catch (_) {}
        }
        if (ok) resolve(adapter);
        else reject(new Error('Video metadata unavailable'));
      };
      const onProbeTime = () => {
        if (probingInf && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          finish(true);
        }
      };
      const onMeta = () => {
        if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          finish(true);
        } else if (videoEl.duration === Infinity && !probingInf) {
          probingInf = true;
          try { videoEl.currentTime = 1e10; } catch (_) {}
        }
      };
      const onErr = () => finish(false);
      const timer = setTimeout(() => {
        if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) finish(true);
        else finish(false);
      }, 12000);
      videoEl.addEventListener('loadedmetadata', onMeta);
      videoEl.addEventListener('durationchange', onMeta);
      videoEl.addEventListener('timeupdate', onProbeTime);
      videoEl.addEventListener('error', onErr);
      if (videoEl.readyState >= 1 && videoEl.duration === Infinity) onMeta();
    }).catch(e => {
      entry.cleanup?.();
      players.delete(videoEl);
      throw e;
    });
    players.set(videoEl, entry);
    return entry.promise;
  }

  function connectPlayer(frame) {
    if (!frame) return Promise.reject(new Error('No video frame'));
    if (frame.tagName === 'VIDEO') return connectDirectVideo(frame);
    if (players.has(frame)) return players.get(frame).promise;
    const entry = { player: null, promise: null, liveTrim: null, rangeTimer: 0, wasPlaying: false };
    entry.promise = loadAPI().then(YT => new Promise((resolve, reject) => {
      if (!frame.isConnected) {
        reject(new Error('Player removed'));
        return;
      }
      let timer = setTimeout(() => reject(new Error('Player unavailable')), 12000);
      try {
        entry.player = new YT.Player(frame, {
          events: {
            onReady: e => {
              clearTimeout(timer);
              entry.rangeTimer = setInterval(() => {
                if (!frame.isConnected) {
                  clearInterval(entry.rangeTimer);
                  return;
                }
                const t = entry.liveTrim;
                if (!t || session?.el?.contains(frame)) return;
                try {
                  const playing = e.target.getPlayerState() === 1;
                  const wasPlaying = entry.wasPlaying;
                  entry.wasPlaying = playing;
                  if (playing) {
                    const now = e.target.getCurrentTime();
                    if (now < (t.start || 0) - 0.5 || (!wasPlaying && t.end != null && now >= t.end)) {
                      e.target.seekTo(t.start || 0, true);
                    } else if (t.end != null && now >= t.end) {
                      e.target.pauseVideo();
                      entry.wasPlaying = false;
                    }
                  }
                } catch (_) {}
              }, 160);
              resolve(e.target);
            },
            onError: () => {
              clearTimeout(timer);
              reject(new Error('Video unavailable'));
            }
          }
        });
      } catch (e) {
        clearTimeout(timer);
        reject(e);
      }
    })).catch(e => {
      players.delete(frame);
      throw e;
    });
    players.set(frame, entry);
    return entry.promise;
  }

  function warmTrimPlayer(el) {
    if (!editingAllowed() || session?.el === el) return;
    const frame = el.querySelector('.cm-frame iframe.ls-video-youtube, .cm-frame video.cm-video');
    if (frame) connectPlayer(frame).catch(() => {});
  }

  function togglePlayback(el) {
    const frame = el?.querySelector('.cm-frame iframe, .cm-frame video');
    if (!frame) return;
    if (frame.tagName === 'VIDEO') {
      if (frame.paused) frame.play().catch(() => {});
      else frame.pause();
      return;
    }
    connectPlayer(frame).then(p => {
      if (!frame.isConnected) return;
      if (p.getPlayerState() === 1) p.pauseVideo();
      else p.playVideo();
    }).catch(() => {
      el.classList.add('ls-video-native');
      el.addEventListener('pointerleave', () => el.classList.remove('ls-video-native'), { once: true });
    });
  }

  function closeTrim(apply = true) {
    if (session) session.close(apply);
  }

  // Exact accordion unfold animation matching video-interactions.js
  function unfoldTrimBar(bar, panel, collapsed) {
    if (!bar.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    const width = bar.offsetWidth;
    const height = bar.offsetHeight;
    const panelWidth = panel.offsetWidth;
    if (!width || !height || !panelWidth) return () => {};
    panel.style.flex = '0 0 ' + panelWidth + 'px';
    bar.classList.add('is-unfolding');
    const shell = bar.animate([
      { width: collapsed.width + 'px', height: collapsed.height + 'px' },
      { width: width + 'px', height: height + 'px' }
    ], { duration: 300, easing: 'cubic-bezier(.22,.75,.22,1)' });
    const content = panel.animate([
      { opacity: 0, transform: 'translateX(3px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 200, delay: 85, easing: 'ease-out', fill: 'both' });
    let cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      shell.cancel();
      content.cancel();
      bar.classList.remove('is-unfolding');
      panel.style.flex = '';
    }
    shell.onfinish = cleanup;
    return cleanup;
  }

  function openTrim(el, frame, bar, trim) {
    const id = el.dataset.id;
    const n = node(id);
    const url = videoURL(frame);
    const isDirect = frame.tagName === 'VIDEO';
    if (!n || (!url && !isDirect)) return;

    const original = rangeOf(frame, n);
    const ytId = url ? url.pathname.split('/').pop() : '';
    let start = original.start;
    let end = original.end;
    let duration = 0;
    let player = null;
    let closed = false;
    let poll = 0;
    let position = start;
    let previewEnd = null;
    let ready = false;
    let trimGesture = null;
    let digitOwner = null;
    let digits = '';
    let digitValue = null;
    let expanded = false;
    let playerTouched = false;
    let stopUnfold = () => {};
    const originalTitle = trim.title;

    const panel = document.createElement('div');
    panel.className = 'ls-trim-panel';
    panel.innerHTML =
      '<div class="ls-trim-main">' +
        '<div class="ls-trim-track" aria-label="Video timeline">' +
          '<div class="ls-trim-selection"></div>' +
          '<button type="button" class="ls-trim-playhead" role="slider" data-playhead aria-label="Preview position" disabled></button>' +
          '<button type="button" class="ls-trim-handle" role="slider" data-start aria-label="Start time" disabled><span class="ls-trim-time"></span></button>' +
          '<button type="button" class="ls-trim-handle" role="slider" data-end aria-label="End time" disabled><span class="ls-trim-time"></span></button>' +
        '</div>' +
        '<div class="ls-trim-ticks"><span>0:00</span><span data-length></span><span data-duration>—</span></div>' +
      '</div>' +
      '<div class="ls-trim-actions">' +
        '<button type="button" data-preview title="Preview selection" aria-label="Preview selection">' + iconSVG('play') + '</button>' +
        '<button type="button" data-reset title="Reset trim" aria-label="Reset trim">' + iconSVG('reset') + '</button>' +
        '<button type="button" data-close title="Close and save trim" aria-label="Close and save trim">' + iconSVG('close') + '</button>' +
      '</div>' +
      '<div class="ls-trim-status" role="status"></div>';

    const q = s => panel.querySelector(s);
    const a = q('[data-start]');
    const b = q('[data-end]');
    const head = q('[data-playhead]');
    const track = q('.ls-trim-track');
    const valid = () => Number.isSafeInteger(start) && start >= 0 && (end == null || (Number.isSafeInteger(end) && end > start)) && (!duration || (start < duration && (end == null || end <= duration)));

    function paint() {
      const max = duration || 1;
      const stop = end ?? duration;
      const setHandle = (handleEl, value, min, maxValue) => {
        const v = clamp(value, 0, max);
        handleEl.style.left = (v / max * 100) + '%';
        handleEl.disabled = !duration;
        handleEl.setAttribute('aria-valuemin', String(min));
        handleEl.setAttribute('aria-valuemax', String(maxValue));
        handleEl.setAttribute('aria-valuenow', String(v));
        handleEl.setAttribute('aria-valuetext', formatTime(v));
        const label = handleEl.querySelector('.ls-trim-time');
        if (label) {
          const which = handleEl === a ? 'start' : 'end';
          const labelTime = digitOwner === which && digitValue !== null ? formatTime(digitValue) : formatTime(v);
          if (label.textContent !== labelTime) label.textContent = labelTime;
          label.classList.toggle('ls-trim-pending', digitOwner === which && digitValue !== null && digitValue !== v);
        }
      };
      setHandle(a, start, 0, Math.max(0, stop - 1));
      setHandle(b, stop, Math.min(duration, start + 1), duration);
      setHandle(head, position, 0, duration);
      q('.ls-trim-selection').style.left = clamp(start / max * 100, 0, 100) + '%';
      q('.ls-trim-selection').style.right = (100 - clamp(stop / max * 100, 0, 100)) + '%';
      const durationLabel = duration ? formatTime(duration) : '—';
      if (q('[data-duration]').textContent !== durationLabel) q('[data-duration]').textContent = durationLabel;
      const length = stop > start ? formatTime(stop - start) + ' selected' : '';
      if (q('[data-length]').textContent !== length) q('[data-length]').textContent = length;
      track.setAttribute('aria-description', duration ? formatTime(start) + ' – ' + formatTime(stop) + ' / ' + formatTime(duration) + ' · ' + length : '');
      const labelDistance = (stop - start) / max * track.offsetWidth;
      const startLabel = a.querySelector('.ls-trim-time');
      const endLabel = b.querySelector('.ls-trim-time');
      panel.dataset.labelLayout = labelDistance < (startLabel.offsetWidth + endLabel.offsetWidth) / 2 + 8 ? 'split' : 'normal';
      q('[data-preview]').disabled = !ready || !valid() || !duration;
    }

    function clearDigits() {
      digitOwner = null;
      digits = '';
      digitValue = null;
    }

    function seek(sec, commit) {
      playerTouched = true;
      position = sec;
      previewEnd = null;
      try {
        player?.pauseVideo();
        player?.seekTo(sec, commit);
      } catch (_) {}
      paint();
    }

    function updateTrim(which, value, commit) {
      if (which === 'playhead') {
        seek(clamp(Math.round(value), 0, duration), commit);
        return;
      }
      if (start >= duration) start = Math.max(0, duration - 1);
      if (end != null && (end <= start || end > duration)) end = null;
      ({ start, end } = trimBoundary(which, value, start, end, duration));
      seek(which === 'start' ? start : end, commit);
    }

    function digitKey(which, key) {
      if (digitOwner !== which) {
        clearDigits();
        digitOwner = which;
      }
      const result = key === 'Backspace' ? null : appendTimeDigit(digits, key, duration);
      if (key === 'Backspace') {
        digits = digits.slice(0, -1);
        digitValue = digits ? appendTimeDigit('', digits, duration)?.value ?? 0 : 0;
      } else if (result) {
        digits = result.digits;
        digitValue = result.value;
      } else {
        return;
      }
      const v = digitValue;
      if (which === 'start' ? v < (end ?? duration) : v > start) updateTrim(which, v, true);
      else paint();
    }

    const pointerValue = e => {
      const r = track.getBoundingClientRect();
      return Math.round(clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1) * duration);
    };

    track.addEventListener('pointerdown', e => {
      if (!duration || e.button !== 0 || trimGesture) return;
      e.preventDefault();
      e.stopPropagation();
      clearDigits();
      stopUnfold();
      const which = e.target.closest('[data-start]') ? 'start' : e.target.closest('[data-end]') ? 'end' : 'playhead';
      const handle = which === 'start' ? a : which === 'end' ? b : head;
      handle.focus({ preventScroll: true });
      trimGesture = {
        id: e.pointerId,
        which,
        start,
        end,
        position,
        clientX: e.clientX,
        moved: false,
        offset: which === 'playhead' ? 0 : pointerValue(e) - (which === 'start' ? start : end ?? duration)
      };
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
      if (which === 'playhead') updateTrim(which, pointerValue(e), false);
      else paint();
    });

    track.addEventListener('pointermove', e => {
      if (trimGesture?.id !== e.pointerId) return;
      const g = trimGesture;
      if (Math.abs(e.clientX - g.clientX) >= 2) g.moved = true;
      if (g.moved || g.which === 'playhead') updateTrim(g.which, pointerValue(e) - g.offset, false);
    });

    track.addEventListener('pointerup', e => {
      if (trimGesture?.id !== e.pointerId) return;
      const g = trimGesture;
      trimGesture = null;
      if (g.moved || g.which === 'playhead') updateTrim(g.which, pointerValue(e) - g.offset, true);
      try { if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    track.addEventListener('pointercancel', e => {
      if (trimGesture?.id !== e.pointerId) return;
      const g = trimGesture;
      trimGesture = null;
      start = g.start;
      end = g.end;
      seek(g.position, true);
    });

    for (const [handle, which] of [[a, 'start'], [b, 'end'], [head, 'playhead']]) {
      handle.addEventListener('blur', () => {
        clearDigits();
        paint();
      });
      handle.addEventListener('keydown', e => {
        if (!duration) return;
        if (which !== 'playhead' && (/^\d$/.test(e.key) || e.key === 'Backspace')) {
          e.preventDefault();
          e.stopPropagation();
          digitKey(which, e.key);
          return;
        }
        if (e.key === 'Enter' && which !== 'playhead') {
          e.preventDefault();
          clearDigits();
          paint();
          return;
        }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        clearDigits();
        const current = Number(handle.getAttribute('aria-valuenow'));
        const value = e.key === 'Home' ? 0 : e.key === 'End' ? duration : current + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1) * (e.shiftKey ? 10 : 1);
        updateTrim(which, value, true);
      });
    }

    q('[data-preview]').onclick = e => {
      e.stopPropagation();
      if (!ready || !valid()) return;
      clearDigits();
      playerTouched = true;
      previewEnd = end;
      player.seekTo(start, true);
      player.playVideo();
    };
    q('[data-reset]').onclick = e => {
      e.stopPropagation();
      clearDigits();
      start = 0;
      end = null;
      seek(0, true);
    };
    q('[data-close]').onclick = e => {
      e.stopPropagation();
      closeTrim(true);
    };

    session = {
      el,
      close(commit) {
        if (closed) return;
        commit = Boolean(commit && expanded && duration && valid());
        const changed = commit && (start !== original.start || end !== original.end);
        closed = true;
        clearInterval(poll);
        stopUnfold();
        session = null;
        if (frame.isConnected && (playerTouched || changed)) {
          const entry = players.get(frame);
          const saved = commit ? { start, end } : original;
          if (entry && player) {
            entry.liveTrim = saved;
            try {
              player.pauseVideo();
              if (changed) player.seekTo(start, true);
            } catch (_) {}
          }
        }
        el.classList.remove('ls-video-trimming', 'ls-video-trim-pending');
        bar.classList.remove('is-expanded', 'is-pending');
        trim.removeAttribute('aria-busy');
        trim.setAttribute('aria-expanded', 'false');
        trim.title = originalTitle;
        panel.remove();
        if (changed) {
          updateCanvasMedia(id, { trim: normalizeVideoTrim({ start, end }) });
        }
      }
    };

    el.classList.add('ls-video-trim-pending');
    bar.classList.add('is-pending');
    trim.setAttribute('aria-busy', 'true');
    trim.title = 'Preparing video trim';

    function reveal(rawDuration) {
      if (closed || expanded || !el.isConnected || !editingAllowed()) return false;
      const range = initialTrimRange(original, rawDuration);
      if (!range) return false;
      ({ duration, start, end, position } = range);
      const collapsed = { width: Math.min(bar.offsetWidth, el.offsetWidth), height: bar.offsetHeight };
      paint();
      panel.style.visibility = 'hidden';
      bar.append(panel);
      el.classList.remove('ls-video-trim-pending');
      el.classList.add('ls-video-trimming');
      bar.classList.remove('is-pending');
      bar.classList.add('is-expanded');
      trim.removeAttribute('aria-busy');
      trim.setAttribute('aria-expanded', 'true');
      trim.title = originalTitle;
      paint();
      panel.style.visibility = '';
      expanded = true;
      if (document.activeElement === trim) a.focus({ preventScroll: true });
      stopUnfold = unfoldTrimBar(bar, panel, collapsed);
      return true;
    }

    function fail() {
      if (closed) return;
      closeTrim(false);
      if (!trim.isConnected) return;
      trim.title = 'Video duration unavailable. Play the video, then retry trimming.';
      bar.classList.add('is-unavailable');
      setTimeout(() => {
        if (trim.isConnected && session?.el !== el) {
          bar.classList.remove('is-unavailable');
          trim.title = 'Trim video';
        }
      }, 4000);
    }

    connectPlayer(frame).then(p => {
      if (closed) return;
      player = p;
      ready = true;
      const started = Date.now();
      let available = 0;
      try { available = player.getDuration(); } catch (_) {}
      try {
        if (url && url.searchParams.has('end') && !players.get(frame)?.liveTrim) {
          playerTouched = true;
          player.cueVideoById({ videoId: ytId, startSeconds: start });
        }
      } catch (_) {}
      reveal(available);
      poll = setInterval(() => {
        if (closed) return;
        try {
          if (!expanded) reveal(player.getDuration());
          if (!expanded && Date.now() - started > 20000) { fail(); return; }
          if (expanded && player.getPlayerState() === 1) {
            position = player.getCurrentTime();
            if (previewEnd != null && position >= previewEnd) player.pauseVideo();
            paint();
          }
        } catch (_) {
          if (!expanded && Date.now() - started > 20000) fail();
        }
      }, 160);
    }).catch(fail);
  }

  beginVideoCornerResize = function (e, el, id, cornerKind) {
    if (e.button !== 0 || !editingAllowed() || cornerGesture) return false;
    const target = node(id);
    const pos = positions[id];
    if (!target || !pos || !isCanvasMedia(target) || target.media?.mediaType !== 'video') return false;
    const isParentFree = !(typeof isPageMode === 'function' && isPageMode()) && (!target.parent || node(target.parent)?.container?.layout === 'free');
    if (!isParentFree) return false;

    e.preventDefault();
    e.stopPropagation();
    closeTrim(true);
    clearPickupDepth();
    clearHoverUnder();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);
    setSelection([id], id);
    updateSelectionClasses();

    const frame = el.querySelector('.cm-frame video.cm-video, .cm-frame iframe');
    const m = target.media || {};
    const ratioMap = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '4:5': 4 / 5 };
    const capH = el.querySelector(':scope > .cm-caption')?.offsetHeight || (m.caption ? 34 : 0);
    const aspect = (frame?.tagName === 'VIDEO' && frame.videoWidth && frame.videoHeight)
      ? (frame.videoWidth / frame.videoHeight)
      : (ratioMap[m.aspect] || 16 / 9);
    const freeParent = target.parent ? node(target.parent) : null;
    const freeParentPos = freeParent && positions[freeParent.id];
    const freePad = freeParent?.container?.pad || 14;
    const origBoxW = pos.width;
    const origBoxH = Math.max(90, pos.height - capH);

    cornerGesture = {
      kind: cornerKind,
      el,
      id,
      capH,
      aspect,
      w: origBoxW,
      h: origBoxH,
      x: pos.x,
      y: pos.y,
      cx: e.clientX,
      cy: e.clientY,
      handle: e.currentTarget,
      pointerId: e.pointerId,
      parentId: freeParent ? freeParent.id : null,
      parentX: freeParentPos ? freeParentPos.x : 0,
      parentY: freeParentPos ? freeParentPos.y : 0,
      freeContainerMinX: freeParentPos ? (freeParentPos.x + freePad) : undefined,
      freeContainerMinY: freeParentPos ? (freeParentPos.y + CONTAINER_HEADER_H + freePad) : undefined,
      originalNodes: structuredClone(nodes),
      originalSettings: structuredClone(settings),
      moved: false
    };

    try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
    el.classList.add('ls-video-active-gesture', 'is-resizing');
    document.body.classList.add('ls-video-gesturing', 'ls-video-resizing', 'ls-cursor-nwse-resize');
    positionFloatBar();
    return true;
  };

  function moveCornerResize(e) {
    const g = cornerGesture;
    if (!g || g.pointerId !== e.pointerId) return;
    e.preventDefault();
    if (!g.moved && Math.hypot(e.clientX - g.cx, e.clientY - g.cy) < 2) return;
    g.moved = true;
    const scale = pan.scale || 1;
    const dx = (e.clientX - g.cx) / scale;
    const dy = (e.clientY - g.cy) / scale;
    const minW = g.el.querySelector('iframe') ? 200 : 120;
    const box = resizeVideoBox(g, dx, dy, minW);
    const target = node(g.id);
    if (!target) return;
    target.style = target.style || {};
    target.style.customWidth = box.w;
    target.style.customHeight = box.h + g.capH;
    if (g.parentId) {
      target.relX = Math.max(node(g.parentId)?.container?.pad || 14, Math.round(box.x - g.parentX));
      target.relY = Math.max(CONTAINER_HEADER_H + (node(g.parentId)?.container?.pad || 14), Math.round(box.y - g.parentY));
    } else {
      target.x = box.x;
      target.y = box.y;
    }
    layout();
    syncLiveResizeDOM(g.id);
  }

  function finishCornerResize(e, cancel = false) {
    const g = cornerGesture;
    if (!g || (e?.pointerId != null && e.pointerId !== g.pointerId)) return;
    cornerGesture = null;
    document.body.classList.remove('ls-video-gesturing', 'ls-video-resizing', 'ls-cursor-nwse-resize');
    g.el.classList.remove('ls-video-active-gesture', 'is-resizing');
    try { if (g.handle?.hasPointerCapture?.(g.pointerId)) g.handle.releasePointerCapture(g.pointerId); } catch (_) {}
    if (cancel) {
      nodes = g.originalNodes;
      settings = g.originalSettings;
      layout();
      render();
    } else if (g.moved) {
      pushHistory({ nodes: g.originalNodes, settings: g.originalSettings });
      layout();
      persist();
      render();
    } else {
      positionFloatBar();
    }
  }

  function bindVideoElement(el) {
    const frame = el.querySelector('.cm-frame iframe[data-ls-yt], .cm-frame iframe.ls-video-youtube, .cm-frame video.cm-video');
    if (!frame) return;
    const n = node(el.dataset.id);
    if (!n) return;
    if (frame.tagName === 'IFRAME') frame.classList.add('ls-video-youtube');
    if (session?.el !== el) applyTrimToFrame(frame, n);
    if (frame.tagName === 'IFRAME') enableAPI(frame);

    const surface = el.querySelector('.cm-frame > .ls-video-surface');
    if (surface && !surface.dataset.lsBound) {
      surface.dataset.lsBound = '1';
      surface.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          togglePlayback(el);
        }
      });
    }

    const bar = el.querySelector(':scope > .ls-video-trimbar');
    const trimBtn = bar?.querySelector('.ls-video-trim-toggle');
    if (bar && trimBtn && !trimBtn.dataset.lsBound) {
      trimBtn.dataset.lsBound = '1';
      trimBtn.addEventListener('click', e => {
        e.stopPropagation();
        bar.classList.remove('is-unavailable');
        trimBtn.title = 'Trim video';
        if (session?.el === el) {
          closeTrim(true);
        } else {
          closeTrim(true);
          setSelection([el.dataset.id], el.dataset.id);
          updateSelectionClasses();
          const current = el.querySelector('.cm-frame iframe[data-ls-yt], .cm-frame iframe.ls-video-youtube, .cm-frame video.cm-video');
          if (current) openTrim(el, current, bar, trimBtn);
        }
      });
      trimBtn.addEventListener('pointerenter', () => warmTrimPlayer(el));
      el.addEventListener('pointerenter', () => warmTrimPlayer(el));
    }
  }

  syncVideoEditors = function () {
    if (session && (!session.el.isConnected || !editingAllowed())) {
      closeTrim(true);
    }
    for (const [frame, entry] of players) {
      if (!frame.isConnected) {
        players.delete(frame);
        clearInterval(entry.rangeTimer);
        entry.cleanup?.();
        try { entry.player?.destroy?.(); } catch (_) {}
      }
    }
    $$('#nodes .node.is-canvas-media.cm-kind-video.is-populated.ls-video-editable').forEach(bindVideoElement);
  };

  window.__lsVideoToggle = togglePlayback;
  window.__lsVideoCloseExcept = target => {
    if (session && target && !session.el.contains(target)) closeTrim(true);
  };
  window.__lsVideoCommitForDrag = el => {
    if (session?.el === el) closeTrim(true);
  };

  window.addEventListener('pointerdown', e => window.__lsVideoCloseExcept(e.target), true);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cornerGesture) {
      e.preventDefault();
      e.stopImmediatePropagation();
      finishCornerResize(null, true);
      return;
    }
    if (e.key === 'Escape' && session) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeTrim(false);
      return;
    }
  }, true);

  document.addEventListener('pointermove', moveCornerResize, true);
  document.addEventListener('pointerup', e => finishCornerResize(e, false), true);
  document.addEventListener('pointercancel', e => finishCornerResize(e, true), true);
  window.addEventListener('blur', () => finishCornerResize(null, true));
})();

// =========================================================================
// Interactive Image Gallery, 3D Card Stack Physics & Fullscreen Lightbox
// =========================================================================
(() => {
  let stackDrag = null;
  let lastCanvasNodeDragEnd = 0;
  let lightboxState = null;

  document.addEventListener('pointerup', () => {
    if (typeof dragState !== 'undefined' && dragState && dragState.moved) {
      lastCanvasNodeDragEnd = Date.now();
    }
  }, true);

  function animateStackLayersAfterCycle(nodeId, prevTransforms) {
    requestAnimationFrame(() => {
      const stage = document.querySelector(`[data-stack-stage="${CSS.escape(nodeId)}"]`);
      if (!stage) return;
      stage.querySelectorAll('.cm-stack-layer').forEach(layer => {
        const iid = layer.dataset.stackItemId;
        const nextT = layer.style.transform || '';
        const prevT = prevTransforms.get(iid);
        if (prevT && prevT !== nextT && typeof layer.animate === 'function') {
          layer.animate(
            [{ transform: prevT }, { transform: nextT }],
            { duration: 360, easing: 'cubic-bezier(0.22, 1.38, 0.36, 1)' }
          );
        }
      });
    });
  }

  function snapshotStackTransforms(nodeId) {
    const map = new Map();
    const stage = document.querySelector(`[data-stack-stage="${CSS.escape(nodeId)}"]`);
    if (!stage) return map;
    stage.querySelectorAll('.cm-stack-layer').forEach(layer => {
      if (layer.dataset.stackItemId) map.set(layer.dataset.stackItemId, layer.style.transform || '');
    });
    return map;
  }

  function cycleWithSpring(nodeId, delta = 1) {
    const prevMap = snapshotStackTransforms(nodeId);
    if (typeof cycleGalleryStackCard === 'function' && cycleGalleryStackCard(nodeId, 0, { delta, skipHistory: true })) {
      animateStackLayersAfterCycle(nodeId, prevMap);
    }
  }

  function openGalleryLightbox(nodeId, startIndex = 0) {
    const mn = node(nodeId);
    const lb = $('#gallery-lightbox');
    if (!mn || !isCanvasGallery(mn) || !lb) return;
    const items = Array.isArray(mn.media?.items) ? mn.media.items : [];
    if (!items.length) return;
    lightboxState = {
      nodeId: mn.id,
      items,
      index: ((Number(startIndex) || 0) % items.length + items.length) % items.length
    };
    syncGalleryLightboxUI();
    lb.hidden = false;
    lb.classList.add('open');
  }

  function closeGalleryLightbox() {
    const lb = $('#gallery-lightbox');
    lightboxState = null;
    if (!lb) return;
    lb.classList.remove('open');
    lb.hidden = true;
  }

  function syncGalleryLightboxUI() {
    const lb = $('#gallery-lightbox');
    if (!lb || !lightboxState || !lightboxState.items.length) return;
    const { items, index } = lightboxState;
    const item = items[index] || items[0];
    const img = $('#gallery-lightbox-img');
    const counter = $('#gallery-lightbox-counter');
    const cap = $('#gallery-lightbox-caption');
    const prevBtn = $('#gallery-lightbox-prev');
    const nextBtn = $('#gallery-lightbox-next');
    if (img) {
      const rawSrc = item.src || '';
      const resolvedSrc = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(rawSrc, item.thumbSrc || '') : rawSrc;
      img.src = resolvedSrc;
      if (typeof isIdbMediaRef === 'function' && isIdbMediaRef(rawSrc)) {
        img.dataset.idbSrc = rawSrc;
      } else {
        delete img.dataset.idbSrc;
      }
      img.alt = item.caption || `Photo ${index + 1} of ${items.length}`;
      const isPng = typeof isPngImageSrc === 'function' && isPngImageSrc(item.src || '');
      const isWhite = item.cardBg === 'white' || (isPng && item.cardBg !== 'dark');
      img.classList.toggle('is-png', Boolean(isPng));
      img.classList.toggle('is-card-white', Boolean(isWhite));
    }
    if (counter) counter.textContent = `${index + 1} / ${items.length}`;
    if (cap) {
      cap.textContent = item.caption || '';
      cap.hidden = !item.caption;
    }
    const multi = items.length > 1;
    if (prevBtn) prevBtn.hidden = !multi;
    if (nextBtn) nextBtn.hidden = !multi;
  }

  function stepGalleryLightbox(delta) {
    if (!lightboxState || !lightboxState.items.length) return;
    const len = lightboxState.items.length;
    lightboxState.index = ((lightboxState.index + delta) % len + len) % len;
    syncGalleryLightboxUI();
  }

  $('#nodes').addEventListener('pointerdown', e => {
    if (e.button !== 0 || spaceHeld) return;
    if (e.target.closest('button, [data-gal-act], [data-resize]')) return;
    const topLayer = e.target.closest('.cm-stack-layer.is-top[data-stack-card="top"]');
    if (!topLayer) return;
    const nodeId = topLayer.dataset.stackNode;
    const mn = node(nodeId);
    if (!mn || !isCanvasGallery(mn)) return;
    const dragWrap = topLayer.querySelector('.cm-stack-drag-wrap');
    if (!dragWrap) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof closeOverlays === 'function') closeOverlays();
    if (typeof pageReadingMode === 'undefined' || !pageReadingMode) {
      setSelection([mn.id], mn.id);
      const nodeEl = topLayer.closest('.node');
      if (nodeEl) {
        $$('#nodes .node.selected').forEach(el => { if (el !== nodeEl) el.classList.remove('selected'); });
        nodeEl.classList.add('selected');
        if (typeof syncToolbar === 'function') syncToolbar();
        if (typeof positionFloatBar === 'function') positionFloatBar();
      }
    }
    topLayer.classList.add('is-stack-dragging');
    stackDrag = {
      nodeId,
      layerEl: topLayer,
      dragWrapEl: dragWrap,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      moved: false
    };
  });

  window.addEventListener('pointermove', e => {
    if (!stackDrag || e.pointerId !== stackDrag.pointerId) return;
    const dx = e.clientX - stackDrag.startX;
    const dy = e.clientY - stackDrag.startY;
    stackDrag.dx = dx;
    stackDrag.dy = dy;
    if (!stackDrag.moved && Math.hypot(dx, dy) > 5) stackDrag.moved = true;
    // Matches Framer Motion useTransform(y, [-100,100], [60,-60]) and useTransform(x, [-100,100], [-60,60])
    const rotX = Math.max(-60, Math.min(60, (-dy / 100) * 60));
    const rotY = Math.max(-60, Math.min(60, (dx / 100) * 60));
    stackDrag.dragWrapEl.style.transform =
      `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  });

  function finishStackDrag(e, cancelled = false) {
    if (!stackDrag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== stackDrag.pointerId) return;
    const st = stackDrag;
    stackDrag = null;
    st.layerEl.classList.remove('is-stack-dragging');
    const mn = node(st.nodeId);
    const items = mn?.media?.items || [];
    const rect = st.dragWrapEl.getBoundingClientRect();
    const cfgSens = Math.max(40, Math.min(300, Number(mn?.media?.sensitivity) || 120));
    const effSens = Math.min(cfgSens, Math.max(64, Math.round((rect.width || 280) * 0.36)));

    if (!cancelled && st.moved && items.length > 1 && (Math.abs(st.dx) > effSens || Math.abs(st.dy) > effSens)) {
      cycleWithSpring(st.nodeId, 1);
      return;
    }

    if (!cancelled && !st.moved) {
      if (items.length > 1 && mn?.media?.sendToBackOnClick !== false) {
        cycleWithSpring(st.nodeId, 1);
      } else if (items.length >= 1) {
        openGalleryLightbox(st.nodeId, 0);
      }
      return;
    }

    const curT = st.dragWrapEl.style.transform || 'translate3d(0,0,0)';
    st.dragWrapEl.style.transform = '';
    if (typeof st.dragWrapEl.animate === 'function') {
      st.dragWrapEl.animate(
        [{ transform: curT }, { transform: 'translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg)' }],
        { duration: 380, easing: 'cubic-bezier(0.22, 1.42, 0.36, 1)' }
      );
    }
  }

  window.addEventListener('pointerup', e => finishStackDrag(e, false));
  window.addEventListener('pointercancel', e => finishStackDrag(e, true));

  function applyAccordionGalleryState(rootEl, nextIdx, opts = {}) {
    if (!rootEl) return;
    const panels = Array.from(rootEl.querySelectorAll('.ag-panel'));
    const count = panels.length;
    if (!count) return;
    const active = ((Number(nextIdx) || 0) % count + count) % count;
    const isVertical = rootEl.dataset.agOrientation === 'vertical';
    const isEmpty = rootEl.dataset.agEmpty === '1';
    const ratio = Math.max(0.2, Math.min(0.9, Number(rootEl.dataset.agRatio) || 0.52));
    const tilt = Math.max(0, Math.min(20, rootEl.dataset.agTilt !== undefined ? Number(rootEl.dataset.agTilt) : 8));
    const parallax = Math.max(0, Math.min(1.5, rootEl.dataset.agParallax !== undefined ? Number(rootEl.dataset.agParallax) : 0.5));
    const grayscale = rootEl.dataset.agGrayscale !== '0';
    const gap = Math.max(0, Math.min(28, rootEl.dataset.agGap !== undefined ? Number(rootEl.dataset.agGap) : 10));
    const grow = count > 1 ? (ratio * (count - 1)) / (1 - ratio) : 1;

    // Use unscaled layout dimensions (clientWidth/clientHeight) so canvas zoom never breaks media drift/sizing
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(rootEl) : null;
    const padX = cs ? ((parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)) : 20;
    const padY = cs ? ((parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)) : 20;
    const measuredSpan = isVertical
      ? Math.max(0, (rootEl.clientHeight || 0) - padY)
      : Math.max(0, (rootEl.clientWidth || 0) - padX);
    const totalGap = Math.max(0, count - 1) * gap;
    const usable = measuredSpan > 40 ? Math.max(140, measuredSpan - totalGap) : 0;
    const fallbackSize = parseFloat(rootEl.style.getPropertyValue('--ag-media-size')) || 320;
    const mediaSize = usable > 0 ? Math.max(140, Math.round(usable * ratio * 1.22)) : fallbackSize;
    rootEl.style.setProperty('--ag-media-size', `${mediaSize}px`);
    rootEl.dataset.agActive = String(active);

    const nid = rootEl.dataset.galNode;
    if (!opts.skipModelSync && nid && typeof node === 'function') {
      const mn = node(nid);
      if (mn && mn.media && isCanvasGallery(mn) && !isEmpty) {
        mn.media.activeIndex = active;
      }
    }

    panels.forEach((panel, i) => {
      const isAct = i === active;
      const pGrow = isAct ? grow : 1;
      const rot = isAct ? 0 : (i < active ? tilt : -tilt);
      const drift = Math.max(-1.5, Math.min(1.5, active - i));
      const shift = drift * parallax * mediaSize * 0.06;
      panel.classList.toggle('ag-panel--active', isAct);
      panel.setAttribute('aria-current', isAct ? 'true' : 'false');
      panel.style.setProperty('--ag-grow', pGrow.toFixed(4));
      panel.style.setProperty('--ag-rot', `${rot.toFixed(2)}deg`);
      panel.style.setProperty('--ag-shift', `${shift.toFixed(1)}px`);
      panel.style.setProperty('--ag-gray', grayscale && !isAct ? '1' : '0');
      panel.style.setProperty('--ag-dim', isAct ? '0' : '0.35');
    });

    const countEl = rootEl.querySelector('[data-ag-count]');
    if (countEl && !isEmpty) countEl.textContent = `${active + 1} / ${count}`;
    rootEl.querySelectorAll('.cm-gallery-hud [data-gal-act="lightbox"]').forEach(btn => {
      btn.dataset.galIdx = String(active);
    });
  }

  let accResizeObserver = null;
  function observeAccordionGalleries() {
    const nodesEl = $('#nodes');
    if (!nodesEl) return;
    const roots = nodesEl.querySelectorAll('.cm-gallery-shell.is-accordion');
    if (!roots.length) return;
    if (typeof ResizeObserver === 'function' && !accResizeObserver) {
      accResizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          const el = entry.target;
          if (!el || !el.isConnected) continue;
          applyAccordionGalleryState(el, Number(el.dataset.agActive) || 0);
        }
      });
    }
    roots.forEach(el => {
      if (accResizeObserver && el.dataset.agObserved !== '1') {
        accResizeObserver.observe(el);
        el.dataset.agObserved = '1';
      }
      applyAccordionGalleryState(el, Number(el.dataset.agActive) || 0);
    });
  }
  window.syncAccordionGallerySizes = observeAccordionGalleries;

  const nodesHostForAcc = $('#nodes');
  if (nodesHostForAcc) {
    nodesHostForAcc.addEventListener('pointerover', e => {
      if (window.__galReordering) return;
      const panel = e.target.closest('.ag-panel');
      if (!panel) return;
      const root = panel.closest('.cm-gallery-shell.is-accordion');
      if (!root || root.dataset.agTrigger === 'click') return;
      if (e.relatedTarget && panel.contains(e.relatedTarget)) return;
      const idx = Number(panel.dataset.agIdx);
      if (!Number.isFinite(idx) || Number(root.dataset.agActive) === idx) return;
      applyAccordionGalleryState(root, idx);
    });

    nodesHostForAcc.addEventListener('focusin', e => {
      const panel = e.target.closest('.ag-panel');
      if (!panel) return;
      const root = panel.closest('.cm-gallery-shell.is-accordion');
      if (!root) return;
      const idx = Number(panel.dataset.agIdx);
      if (Number.isFinite(idx) && Number(root.dataset.agActive) !== idx) {
        applyAccordionGalleryState(root, idx);
      }
    });

    nodesHostForAcc.addEventListener('dblclick', e => {
      const panel = e.target.closest('.ag-panel');
      if (!panel) return;
      const root = panel.closest('.cm-gallery-shell.is-accordion');
      if (!root) return;
      e.stopPropagation();
      const nid = root.dataset.galNode;
      const idx = Number(panel.dataset.agIdx) || 0;
      const isReadMode = typeof pageReadingMode !== 'undefined' && Boolean(pageReadingMode);
      if (root.dataset.agEmpty === '1') {
        if (!isReadMode) triggerDirectMediaUpload({ targetNodeId: nid, accept: 'image/*', multiple: true });
      } else {
        openGalleryLightbox(nid, idx);
      }
    });

    nodesHostForAcc.addEventListener('keydown', e => {
      const panel = e.target.closest('.ag-panel');
      if (!panel) return;
      const root = panel.closest('.cm-gallery-shell.is-accordion');
      if (!root) return;
      const panels = Array.from(root.querySelectorAll('.ag-panel'));
      if (panels.length < 2) return;
      const curIdx = Number(panel.dataset.agIdx) || 0;
      let nextIdx = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        nextIdx = (curIdx + 1) % panels.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        nextIdx = (curIdx - 1 + panels.length) % panels.length;
      } else if (e.key === 'Enter' || e.key === ' ') {
        const nid = root.dataset.galNode;
        const isReadMode = typeof pageReadingMode !== 'undefined' && Boolean(pageReadingMode);
        if (root.dataset.agEmpty === '1') {
          e.preventDefault();
          if (!isReadMode) triggerDirectMediaUpload({ targetNodeId: nid, accept: 'image/*', multiple: true });
        } else if (nid && Number(root.dataset.agActive) === curIdx) {
          e.preventDefault();
          openGalleryLightbox(nid, curIdx);
        } else {
          e.preventDefault();
          applyAccordionGalleryState(root, curIdx);
        }
        return;
      }
      if (nextIdx >= 0) {
        e.preventDefault();
        e.stopPropagation();
        applyAccordionGalleryState(root, nextIdx);
        panels[nextIdx]?.focus({ preventScroll: true });
      }
    });

    if (typeof MutationObserver === 'function') {
      const accMutObs = new MutationObserver(() => {
        if (nodesHostForAcc.querySelector('.cm-gallery-shell.is-accordion:not([data-ag-observed="1"])')) {
          observeAccordionGalleries();
        }
      });
      accMutObs.observe(nodesHostForAcc, { childList: true, subtree: true });
    }
    observeAccordionGalleries();
  }

  $('#nodes').addEventListener('click', e => {
    const galBtn = e.target.closest('[data-gal-act]');
    if (!galBtn) return;
    const act = galBtn.dataset.galAct;
    const nid = galBtn.dataset.galNode;
    if (galBtn.dataset.galAct === 'lightbox' || galBtn.dataset.galAct === 'acc-select' || galBtn.dataset.galAct === 'car-select') {
      if (Date.now() - lastCanvasNodeDragEnd < 280) return;
    }
    e.stopPropagation();
    const mn = node(nid);
    if (!mn || !isCanvasGallery(mn)) return;
    const isReadMode = typeof pageReadingMode !== 'undefined' && Boolean(pageReadingMode);
    if (isReadMode && ['acc-orient', 'acc-gray', 'acc-bg', 'add', 'remove-item'].includes(act)) {
      return;
    }
    if (!isReadMode) {
      setSelection([mn.id], mn.id);
    }
    if (act === 'stack-next') {
      cycleWithSpring(mn.id, 1);
    } else if (act === 'stack-prev') {
      cycleWithSpring(mn.id, -1);
    } else if (act === 'car-next') {
      setGalleryActiveIndex(mn.id, (mn.media?.activeIndex || 0) + 1);
    } else if (act === 'car-prev') {
      setGalleryActiveIndex(mn.id, (mn.media?.activeIndex || 0) - 1);
    } else if (act === 'car-select') {
      setGalleryActiveIndex(mn.id, Number(galBtn.dataset.galIdx) || 0);
    } else if (act === 'acc-select') {
      const idx = Number(galBtn.dataset.agIdx ?? galBtn.dataset.galIdx) || 0;
      const root = galBtn.closest('.cm-gallery-shell.is-accordion');
      const isEmpty = root?.dataset.agEmpty === '1' || !(mn.media?.items?.length);
      const triggerMode = root?.dataset.agTrigger || 'hover';
      const curActive = root ? (Number(root.dataset.agActive) || 0) : (Number(mn.media?.activeIndex) || 0);
      if (idx !== curActive) {
        if (root) applyAccordionGalleryState(root, idx);
        if (!isEmpty && mn.media) mn.media.activeIndex = idx;
      } else if (isEmpty) {
        if (!isReadMode) triggerDirectMediaUpload({ targetNodeId: mn.id, accept: 'image/*', multiple: true });
      } else if (triggerMode === 'click') {
        openGalleryLightbox(mn.id, idx);
      }
    } else if (act === 'acc-orient') {
      const nextOrient = mn.media?.accordionOrientation === 'vertical' ? 'horizontal' : 'vertical';
      const curPos = typeof positions !== 'undefined' ? positions[mn.id] : null;
      const curSize = curPos && curPos.width > 0 && curPos.height > 0
        ? { width: Math.round(curPos.width), height: Math.round(curPos.height) }
        : (typeof nodeSize === 'function' ? nodeSize(mn) : null);
      if (curSize && curSize.width > 0 && curSize.height > 0) {
        if (!mn.style || typeof mn.style !== 'object') mn.style = {};
        mn.style.customWidth = Math.round(curSize.width);
        mn.style.customHeight = Math.round(curSize.height);
      }
      updateCanvasMedia(mn.id, { accordionOrientation: nextOrient });
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive() && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ animate: true });
      }
    } else if (act === 'acc-gray') {
      const nextGray = !(mn.media?.accordionGrayscale !== false);
      updateCanvasMedia(mn.id, { accordionGrayscale: nextGray });
    } else if (act === 'acc-bg') {
      const nextBackdrop = !(mn.media?.accordionBackdrop !== false);
      updateCanvasMedia(mn.id, { accordionBackdrop: nextBackdrop });
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive() && typeof window.centerStashFocusView === 'function') {
        window.centerStashFocusView({ animate: true });
      }
    } else if (act === 'add') {
      triggerDirectMediaUpload({ targetNodeId: mn.id, accept: 'image/*', multiple: true });
    } else if (act === 'remove-item') {
      removeGalleryItem(mn.id, galBtn.dataset.galItem);
    } else if (act === 'lightbox') {
      openGalleryLightbox(mn.id, Number(galBtn.dataset.galIdx) || 0);
    }
  });

  $('#gallery-lightbox')?.addEventListener('click', e => {
    const actEl = e.target.closest('[data-glb-act]');
    if (!actEl) return;
    const act = actEl.dataset.glbAct;
    if (act === 'close') closeGalleryLightbox();
    else if (act === 'prev') stepGalleryLightbox(-1);
    else if (act === 'next') stepGalleryLightbox(1);
  });

  // =========================================================================
  // Hover Drill-Through Live Rearrange & Drag-Out for Gallery Images
  // (No line preview: real panels/tiles FLIP-reflow live inside the gallery;
  //  drag outside to pop out onto canvas/page, table cell, another gallery,
  //  or into the right-side Shelf!)
  // =========================================================================
  let galReorderDrag = null;

  function getGallerySiblings(st) {
    return Array.from(st.parentEl.querySelectorAll(st.itemSel)).filter(el => el.parentElement === st.parentEl);
  }

  function isPointerInsideGalleryShell(shellEl, clientX, clientY, pad = 18) {
    if (!shellEl) return false;
    const r = shellEl.getBoundingClientRect();
    return clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad;
  }

  function hitOtherGalleryAtClient(clientX, clientY, excludeNodeId) {
    const shells = Array.from(document.querySelectorAll('#nodes .cm-gallery-shell'));
    for (let i = shells.length - 1; i >= 0; i--) {
      const sh = shells[i];
      const nid = sh.dataset.galNode;
      if (!nid || nid === excludeNodeId) continue;
      const r = sh.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return { shellEl: sh, nodeId: nid };
      }
    }
    return null;
  }

  function clearGalleryDropTargets() {
    document.querySelectorAll('.cm-gallery-shell.is-gal-drop-target').forEach(el => el.classList.remove('is-gal-drop-target'));
  }

  function computeGalleryTargetIndex(st, clientX, clientY) {
    const siblings = getGallerySiblings(st);
    const n = siblings.length;
    if (n <= 1) return 0;

    // Accordion slots are equalized via CSS while reordering; compute mathematically
    // from the static container bounds so mid-animation panel rects can never flicker.
    if (st.isAccordion && st.parentEl) {
      const pr = st.parentEl.getBoundingClientRect();
      const cs = typeof getComputedStyle === 'function' ? getComputedStyle(st.parentEl) : null;
      if (st.mode === 'vertical') {
        const pt = cs ? (parseFloat(cs.paddingTop) || 0) : 10;
        const pb = cs ? (parseFloat(cs.paddingBottom) || 0) : 10;
        const span = Math.max(1, pr.height - pt - pb);
        const rel = Math.max(0, Math.min(span - 0.01, clientY - (pr.top + pt)));
        return Math.max(0, Math.min(n - 1, Math.floor((rel / span) * n)));
      }
      const pl = cs ? (parseFloat(cs.paddingLeft) || 0) : 10;
      const prPad = cs ? (parseFloat(cs.paddingRight) || 0) : 10;
      const span = Math.max(1, pr.width - pl - prPad);
      const rel = Math.max(0, Math.min(span - 0.01, clientX - (pr.left + pl)));
      return Math.max(0, Math.min(n - 1, Math.floor((rel / span) * n)));
    }

    if (st.mode === 'vertical') {
      let bestIdx = st.currentIdx;
      for (let i = 0; i < n; i++) {
        const r = siblings[i].getBoundingClientRect();
        if (clientY >= r.top && clientY <= r.bottom) return i;
        if (clientY < r.top + r.height / 2) {
          bestIdx = i;
          return bestIdx;
        }
      }
      return n - 1;
    }

    if (st.mode === 'grid') {
      let bestIdx = st.currentIdx;
      let bestDist = Infinity;
      for (let i = 0; i < n; i++) {
        const r = siblings[i].getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dist = Math.hypot((clientX - cx) * 0.85, (clientY - cy) * 1.25);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    // Carousel thumbnails (horizontal)
    for (let i = 0; i < n; i++) {
      const r = siblings[i].getBoundingClientRect();
      if (clientX < r.left + r.width / 2) return i;
    }
    return n - 1;
  }

  function moveGallerySourceElLive(st, targetIdx) {
    const siblings = getGallerySiblings(st);
    const n = siblings.length;
    if (n < 2) return;
    const clampedTarget = Math.max(0, Math.min(n - 1, targetIdx));
    const curIdx = siblings.indexOf(st.sourceEl);
    if (curIdx < 0 || curIdx === clampedTarget) return;

    // FLIP — record First rects before DOM move
    const firstRects = new Map();
    for (const el of siblings) {
      firstRects.set(el, el.getBoundingClientRect());
    }

    // Reorder sourceEl live inside its real container
    if (clampedTarget > curIdx) {
      const afterEl = siblings[clampedTarget];
      st.parentEl.insertBefore(st.sourceEl, afterEl.nextSibling);
    } else {
      const beforeEl = siblings[clampedTarget];
      st.parentEl.insertBefore(st.sourceEl, beforeEl);
    }
    st.currentIdx = clampedTarget;

    // FLIP — animate sibling shifts via WAAPI translate (equalized accordion slots stay rock-solid!)
    const updated = getGallerySiblings(st);
    for (const el of updated) {
      if (el === st.sourceEl) continue;
      const first = firstRects.get(el);
      if (!first) continue;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      if (typeof el.animate === 'function') {
        try {
          el.animate(
            [
              { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px` },
              { translate: '0px 0px' }
            ],
            { duration: 185, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
        } catch (_) {}
      }
    }
  }

  function restoreGalleryOriginalDomOrder(st) {
    if (!st || !st.parentEl || !Array.isArray(st.origSiblings) || !st.origSiblings.length) return;
    const anchor = st.origNextSibling && st.origNextSibling.parentElement === st.parentEl ? st.origNextSibling : null;
    for (const el of st.origSiblings) {
      if (el && el.parentElement === st.parentEl) {
        st.parentEl.insertBefore(el, anchor);
      }
    }
    if (st.isAccordion && st.shellEl?.isConnected) {
      applyAccordionGalleryState(st.shellEl, st.origActiveIdx, { skipModelSync: true });
    }
  }

  function ensureGalleryPopoutPreview(st) {
    if (st.popout) return st.popout;
    if (!isFreeformMode() || (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive())) return null;
    const srcNode = typeof node === 'function' ? node(st.nodeId) : null;
    const srcItem = srcNode && Array.isArray(srcNode.media?.items)
      ? srcNode.media.items.find(it => it && it.id === st.itemId)
      : null;
    const mediaCfg = srcItem && typeof galleryItemToMediaConfig === 'function'
      ? galleryItemToMediaConfig(srcItem)
      : null;
    if (!mediaCfg) return null;
    const virtId = `__gal_popout_${st.itemId}`;
    const normMedia = normalizeCanvasMediaConfig(mediaCfg);
    const virtNode = normalizeNode({
      id: virtId,
      parent: null,
      nodeKind: 'media',
      media: normMedia,
      x: 0,
      y: 0,
      title: normMedia.caption || 'Photo',
      subtitle: '',
      mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
    });
    const origNodes = structuredClone(nodes);
    const origWithVirt = structuredClone(origNodes);
    origWithVirt.push(virtNode);
    st.popout = {
      id: virtId,
      topDragIds: [virtId],
      liftedIds: [virtId],
      liftedSet: new Set([virtId]),
      originalNodes: origNodes,
      origWithVirt,
      originalJSON: JSON.stringify(origNodes),
      initialPositions: structuredClone(positions),
      initialMeasuredHeights: { ...measuredHeights },
      freeformDrag: true,
      freeformPreviewKey: '__init__',
      freeformPreviewTarget: null
    };
    return st.popout;
  }

  function clearGalleryPopoutPreview(st, opts = {}) {
    if (!st || !st.popout) return;
    const p = st.popout;
    if (typeof clearFreeformDropIndicators === 'function') clearFreeformDropIndicators();
    if (typeof cancelDragAnim === 'function') cancelDragAnim();
    if (opts.restore !== false && p.didMutate) {
      nodes = structuredClone(p.originalNodes);
      measuredHeights = { ...p.initialMeasuredHeights };
      layout();
      if (typeof applyFreeformContainerPreview === 'function') {
        applyFreeformContainerPreview(p, null, false);
      } else {
        positions = structuredClone(p.initialPositions);
      }
      p.didMutate = false;
    }
    p.freeformPreviewKey = '__init__';
    p.freeformPreviewTarget = null;
    if (opts.drop) st.popout = null;
  }

  function updateGalleryPopoutPreview(st, clientX, clientY) {
    const p = ensureGalleryPopoutPreview(st);
    if (!p || typeof findFreeformContainerAt !== 'function' || typeof applyFreeformContainerDrop !== 'function') return;
    const world = screenToWorld(clientX, clientY);
    const hitCtr = findFreeformContainerAt(world.x, world.y, p.liftedSet, p.initialPositions);
    if (!hitCtr) {
      if (p.freeformPreviewKey !== 'canvas') {
        clearGalleryPopoutPreview(st, { restore: true, drop: false });
        p.freeformPreviewKey = 'canvas';
        p.freeformPreviewTarget = null;
      }
      return;
    }
    const origHitCtr = node(hitCtr.id, p.origWithVirt) || hitCtr;
    const cfg = origHitCtr.container || normalizeCanvasContainerConfig({});
    if (cfg.layout === 'free') {
      const key = `free:${hitCtr.id}`;
      if (key !== p.freeformPreviewKey) {
        p.freeformPreviewKey = key;
        p.freeformPreviewTarget = { kind: 'free', containerId: hitCtr.id };
        if (typeof syncFreeformDropSlot === 'function') syncFreeformDropSlot(p, hitCtr.id, false);
      }
      return;
    }
    if (cfg.layout === 'grid') {
      const gridTarget = computeGridDropTarget(origHitCtr, world.x, world.y, p);
      const key = `grid:${hitCtr.id}:${gridTarget.gridSpan || 1}:${gridTarget.gridCol}:${gridTarget.insertSibIdx}:${gridTarget.gridY ?? 't'}:${gridTarget.insertNewCol ? 1 : 0}:${gridTarget.makePartnerCol ? (gridTarget.makePartnerCol.id + '_' + gridTarget.makePartnerCol.col) : ''}`;
      if (key !== p.freeformPreviewKey) {
        const candidate = applyFreeformContainerDrop(structuredClone(p.origWithVirt), p.topDragIds, hitCtr.id, -1, null, gridTarget);
        if (candidate) {
          p.freeformPreviewKey = key;
          p.freeformPreviewTarget = { kind: 'grid', containerId: hitCtr.id, gridTarget };
          p.didMutate = true;
          measuredHeights = { ...p.initialMeasuredHeights };
          nodes = candidate;
          layout();
          if (typeof syncPreviewMeasuredHeights === 'function') syncPreviewMeasuredHeights(p);
          if (typeof applyFreeformContainerPreview === 'function') applyFreeformContainerPreview(p, hitCtr.id, true);
        }
      }
      return;
    }
    const sideTarget = cfg.layout === 'column' ? computeColumnSideDropTarget(origHitCtr, world.x, world.y, p) : null;
    if (sideTarget) {
      const key = `colside:${hitCtr.id}:${sideTarget.sidePartnerId}:${sideTarget.gridCol}:${sideTarget.gridY ?? 't'}`;
      if (key !== p.freeformPreviewKey) {
        const candidate = applyFreeformContainerDrop(structuredClone(p.origWithVirt), p.topDragIds, hitCtr.id, -1, null, sideTarget);
        if (candidate) {
          p.freeformPreviewKey = key;
          p.freeformPreviewTarget = { kind: 'grid', containerId: hitCtr.id, gridTarget: sideTarget };
          p.didMutate = true;
          measuredHeights = { ...p.initialMeasuredHeights };
          nodes = candidate;
          layout();
          if (typeof syncPreviewMeasuredHeights === 'function') syncPreviewMeasuredHeights(p);
          if (typeof applyFreeformContainerPreview === 'function') applyFreeformContainerPreview(p, hitCtr.id, true);
        }
      }
      return;
    }
    const insertIndex = computeContainerInsertIndex(origHitCtr, world.x, world.y, p);
    const key = `ctr:${hitCtr.id}:${insertIndex}`;
    if (key !== p.freeformPreviewKey) {
      const candidate = applyFreeformContainerDrop(structuredClone(p.origWithVirt), p.topDragIds, hitCtr.id, insertIndex);
      if (candidate) {
        p.freeformPreviewKey = key;
        p.freeformPreviewTarget = { kind: 'structured', containerId: hitCtr.id, insertIndex };
        p.didMutate = true;
        measuredHeights = { ...p.initialMeasuredHeights };
        nodes = candidate;
        layout();
        if (typeof syncPreviewMeasuredHeights === 'function') syncPreviewMeasuredHeights(p);
        if (typeof applyFreeformContainerPreview === 'function') applyFreeformContainerPreview(p, hitCtr.id, true);
      }
    }
  }

  function cleanupGalleryReorderDrag(st, keepGhost = false) {
    if (!st) return;
    if (st.ghostEl && !keepGhost) st.ghostEl.remove();
    if (st.shellEl) st.shellEl.classList.remove('is-gal-reordering');
    if (st.sourceEl) st.sourceEl.classList.remove('is-gal-dragging', 'is-gal-detached');
    clearGalleryDropTargets();
    if (typeof clearTableCellDropTargets === 'function') clearTableCellDropTargets();
    document.body.classList.remove('gal-reordering');
    window.__galReordering = false;
  }

  function finishGalleryReorderDrag(e, cancelled = false) {
    const st = galReorderDrag;
    if (!st) return;
    if (!cancelled && e && e.pointerId !== undefined && e.pointerId !== st.pointerId) return;
    galReorderDrag = null;
    const wasActive = st.active;
    const keepGhostForStash = !cancelled && wasActive && st.hoverStash && st.ghostEl;
    const popoutTarget = st.popout?.freeformPreviewTarget ? structuredClone(st.popout.freeformPreviewTarget) : null;
    clearGalleryPopoutPreview(st, { restore: true, drop: true });
    if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(null, null);
    if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
    if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
    cleanupGalleryReorderDrag(st, Boolean(keepGhostForStash));
    if (!wasActive || cancelled) {
      restoreGalleryOriginalDomOrder(st);
      if (keepGhostForStash && st.ghostEl) st.ghostEl.remove();
      return;
    }
    lastCanvasNodeDragEnd = Date.now();
    const isCopy = Boolean(e && e.altKey);

    // 1. Dropped onto right-side Shelf / Holding Drawer
    if (st.hoverStash && typeof stashGalleryItem === 'function') {
      restoreGalleryOriginalDomOrder(st);
      const activeScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
      const activeF = typeof window.getActiveStashFolderId === 'function' ? window.getActiveStashFolderId() : null;
      const candidateFolderId = st.hoverStashFolderId
        || (activeF && typeof isFolderCompatibleWithKind === 'function' && isFolderCompatibleWithKind(activeF, 'media', 'image', activeScope) ? activeF : null)
        || undefined;
      let duplicateExisting = null;
      const saved = (activeScope === 'library' && typeof copyGalleryItemToLibrary === 'function')
        ? copyGalleryItemToLibrary(st.nodeId, st.itemId, { folderId: candidateFolderId, onDuplicate: ex => { duplicateExisting = ex; } })
        : stashGalleryItem(st.nodeId, st.itemId, { copy: isCopy, folderId: candidateFolderId });
      if (saved) {
        const actualFolderId = saved.folderId;
        if (st.ghostEl && typeof window.settleGhostToStash === 'function') {
          window.settleGhostToStash(st.ghostEl, actualFolderId, saved.id);
        } else if (st.ghostEl) {
          st.ghostEl.remove();
        }
        const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, activeScope)?.name || '') : '';
        if (typeof toast === 'function') {
          toast(activeScope === 'library'
            ? `Saved copy of "${saved.title}" to ${fName ? `"${fName}"` : 'Library'}`
            : `Saved "${saved.title}" to ${fName ? `"${fName}"` : 'shelf'}`);
        }
      } else if (duplicateExisting) {
        if (typeof toast === 'function') toast('Already in Library');
        if (st.ghostEl && typeof window.settleGhostToStash === 'function') {
          window.settleGhostToStash(st.ghostEl, duplicateExisting.folderId, duplicateExisting.id);
        } else if (st.ghostEl) {
          st.ghostEl.remove();
        }
      } else if (st.ghostEl) {
        st.ghostEl.remove();
      }
      return;
    }

    // 2. Dropped into a table cell
    if (st.hoverCell && typeof extractGalleryItemToTableCell === 'function') {
      restoreGalleryOriginalDomOrder(st);
      const toNodeId = st.hoverCell.dataset.tableCell;
      const toTableKey = st.hoverCell.dataset.tableKey || 'table';
      const toRow = Number(st.hoverCell.dataset.row);
      const toCol = Number(st.hoverCell.dataset.col);
      const inserted = extractGalleryItemToTableCell(st.nodeId, st.itemId, toNodeId, toTableKey, toRow, toCol, { copy: isCopy });
      if (inserted && typeof toast === 'function') toast('Moved image to cell');
      return;
    }

    // 3. Dropped into another gallery node
    if (st.hoverGalleryId && typeof moveGalleryItemToGallery === 'function') {
      restoreGalleryOriginalDomOrder(st);
      const moved = moveGalleryItemToGallery(st.nodeId, st.itemId, st.hoverGalleryId, { copy: isCopy });
      if (moved && typeof toast === 'function') toast(isCopy ? 'Copied image to gallery' : 'Moved image to gallery');
      return;
    }

    // 4. Dropped outside the source gallery onto canvas / page / container
    if (st.isOutside && typeof extractGalleryItemToCanvas === 'function') {
      restoreGalleryOriginalDomOrder(st);
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) {
        return;
      }
      const w = screenToWorld(st.lastX, st.lastY);
      const created = extractGalleryItemToCanvas(st.nodeId, st.itemId, Math.round(w.x - 150), Math.round(w.y - 110), { copy: isCopy, silent: Boolean(popoutTarget) });
      if (created && popoutTarget && typeof applyFreeformContainerDrop === 'function') {
        if (popoutTarget.kind === 'grid' && popoutTarget.containerId) {
          const next = applyFreeformContainerDrop(structuredClone(nodes), [created.id], popoutTarget.containerId, -1, null, popoutTarget.gridTarget);
          if (next) nodes = next;
        } else if (popoutTarget.kind === 'structured' && popoutTarget.containerId) {
          const next = applyFreeformContainerDrop(structuredClone(nodes), [created.id], popoutTarget.containerId, popoutTarget.insertIndex);
          if (next) nodes = next;
        } else if (popoutTarget.kind === 'free' && popoutTarget.containerId) {
          const ctrPos = positions[popoutTarget.containerId];
          const ctrNode = node(popoutTarget.containerId);
          const pad = ctrNode?.container?.pad || 16;
          const freeMap = {
            [created.id]: {
              relX: ctrPos ? Math.max(pad, Math.round(w.x - 150 - ctrPos.x)) : pad,
              relY: ctrPos ? Math.max(CONTAINER_HEADER_H + pad, Math.round(w.y - 110 - ctrPos.y)) : (CONTAINER_HEADER_H + pad)
            }
          };
          const next = applyFreeformContainerDrop(structuredClone(nodes), [created.id], popoutTarget.containerId, -1, freeMap);
          if (next) nodes = next;
        }
        setSelection([created.id], created.id);
        layout();
        persist();
        render();
      }
      if (created && typeof toast === 'function') toast(isCopy ? 'Copied image to canvas' : 'Pulled image out of gallery');
      return;
    }

    // 5. Reordered live inside the same gallery
    const finalIdx = st.currentIdx;
    restoreGalleryOriginalDomOrder(st);
    if (finalIdx !== st.fromIdx && typeof reorderGalleryItems === 'function') {
      reorderGalleryItems(st.nodeId, st.fromIdx, finalIdx);
    }
  }

  window.__armGalleryReorder = function armGalleryReorder(e, itemEl) {
    if (!itemEl || typeof pageReadingMode !== 'undefined' && pageReadingMode) return false;
    const shellEl = itemEl.closest('.cm-gallery-shell');
    if (!shellEl) return false;
    const nid = itemEl.dataset.galNode || shellEl.dataset.galNode;
    const mn = nid && typeof node === 'function' ? node(nid) : null;
    if (!mn || !isCanvasGallery(mn)) return false;
    const items = Array.isArray(mn.media?.items) ? mn.media.items : [];
    if (!items.length) return false;

    let itemSel = '.ag-panel:not(.is-placeholder)';
    let mode = 'horizontal';
    const isAccordion = shellEl.classList.contains('is-accordion');
    if (itemEl.matches('.cm-grid-tile')) {
      itemSel = '.cm-grid-tile';
      mode = 'grid';
    } else if (itemEl.matches('.cm-car-thumb')) {
      itemSel = '.cm-car-thumb';
      mode = 'horizontal';
    } else if (shellEl.dataset.agOrientation === 'vertical') {
      mode = 'vertical';
    }
    const parentEl = itemEl.parentElement;
    if (!parentEl) return false;
    const siblings = Array.from(parentEl.querySelectorAll(itemSel)).filter(el => el.parentElement === parentEl);
    const fromIdx = siblings.indexOf(itemEl);
    if (fromIdx < 0 || !items[fromIdx]) return false;

    const srcRect = itemEl.getBoundingClientRect();
    const imgEl = itemEl.querySelector('img');
    const lastSib = siblings[siblings.length - 1];
    galReorderDrag = {
      pointerId: e.pointerId,
      nodeId: nid,
      itemId: items[fromIdx].id,
      shellEl,
      parentEl,
      sourceEl: itemEl,
      itemSel,
      isAccordion,
      origSiblings: siblings.slice(),
      origNextSibling: lastSib ? lastSib.nextSibling : null,
      origActiveIdx: Number(shellEl.dataset.agActive) || Number(mn.media?.activeIndex) || 0,
      mode,
      fromIdx,
      currentIdx: fromIdx,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      srcW: Math.max(54, Math.min(138, Math.round(srcRect.width))),
      srcH: Math.max(54, Math.min(138, Math.round(srcRect.height))),
      imgSrc: imgEl?.currentSrc || imgEl?.src || items[fromIdx]?.src || '',
      active: false,
      isOutside: false,
      hoverStash: false,
      hoverStashFolderId: null,
      hoverCell: null,
      hoverGalleryId: null,
      ghostEl: null
    };
    return true;
  };

  window.addEventListener('pointermove', e => {
    const st = galReorderDrag;
    if (!st || e.pointerId !== st.pointerId) return;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    if (!st.active) {
      if (dist < 5) return;
      st.active = true;
      window.__galReordering = true;
      clearPickupDepth(true);
      st.shellEl.classList.add('is-gal-reordering');
      st.sourceEl.classList.add('is-gal-dragging');
      document.body.classList.add('gal-reordering');
      if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind('media', 'image');

      const ghost = document.createElement('div');
      ghost.className = 'gal-drag-ghost';
      ghost.style.width = `${st.srcW}px`;
      ghost.style.height = `${st.srcH}px`;
      if (st.imgSrc) {
        const gImg = document.createElement('img');
        gImg.src = st.imgSrc;
        gImg.alt = '';
        gImg.draggable = false;
        ghost.appendChild(gImg);
      }
      document.body.appendChild(ghost);
      st.ghostEl = ghost;
    }

    if (st.ghostEl) {
      const gx = e.clientX - st.srcW / 2;
      const gy = e.clientY - st.srcH / 2;
      st.ghostEl.style.transform = `translate3d(${Math.round(gx)}px, ${Math.round(gy)}px, 0) scale(1.04) rotate(1.5deg)`;
    }

    const insideSource = isPointerInsideGalleryShell(st.shellEl, e.clientX, e.clientY, 18);
    if (insideSource) {
      st.isOutside = false;
      st.hoverStash = false;
      st.hoverStashFolderId = null;
      st.hoverCell = null;
      st.hoverGalleryId = null;
      clearGalleryPopoutPreview(st, { restore: true, drop: false });
      st.sourceEl.classList.remove('is-gal-detached');
      if (st.ghostEl) st.ghostEl.classList.remove('is-gal-popout', 'is-over-stash-threshold');
      clearGalleryDropTargets();
      if (typeof clearTableCellDropTargets === 'function') clearTableCellDropTargets();
      if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
      if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
      // Live in-place rearrange preview (NO line indicator!)
      if (st.origSiblings.length >= 2) {
        const targetIdx = computeGalleryTargetIndex(st, e.clientX, e.clientY);
        if (targetIdx !== st.currentIdx) {
          moveGallerySourceElLive(st, targetIdx);
        }
      }
      return;
    }

    // Dragged outside source gallery -> collapse slot preview & evaluate drop target
    st.isOutside = true;
    st.sourceEl.classList.add('is-gal-detached');
    clearGalleryDropTargets();
    if (st.hoverCell) {
      st.hoverCell.classList.remove('is-cell-drop-target');
      st.hoverCell = null;
    }

    // A) Right-side Shelf / Holding Drawer (auto-opens on edge/toggle dwell!)
    const hitStash = typeof hitStashDrawerAtClient === 'function' ? hitStashDrawerAtClient(e.clientX, e.clientY) : false;
    if (hitStash) {
      clearGalleryPopoutPreview(st, { restore: true, drop: false });
      st.hoverStash = true;
      st.hoverGalleryId = null;
      if (typeof window.updateDrawerTabDragDwell === 'function') {
        window.updateDrawerTabDragDwell(e.clientX, e.clientY, { itemKind: 'media', mediaType: 'image' });
      }
      const dropFolderId = typeof hitStashFolderAtClient === 'function' ? hitStashFolderAtClient(e.clientX, e.clientY, 'media', 'image') : null;
      st.hoverStashFolderId = dropFolderId;
      if (typeof setStashDropArmed === 'function') {
        setStashDropArmed(true, { autoOpen: false, folderId: dropFolderId, itemKind: 'media', mediaType: 'image', ghostHeight: 96 });
      }
      if (typeof scheduleStashEdgeAutoOpen === 'function') {
        scheduleStashEdgeAutoOpen(e.clientX, e.clientY, { itemKind: 'media', mediaType: 'image' });
      }
      if (st.ghostEl) {
        st.ghostEl.classList.add('is-over-stash-threshold');
        st.ghostEl.classList.remove('is-gal-popout');
      }
      return;
    }
    st.hoverStash = false;
    st.hoverStashFolderId = null;
    if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
    if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
    if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
    if (st.ghostEl) st.ghostEl.classList.remove('is-over-stash-threshold');

    // B) Table cell container
    const hitCell = typeof hitTableCellAtClient === 'function' ? hitTableCellAtClient(e.clientX, e.clientY, null) : null;
    if (hitCell) {
      clearGalleryPopoutPreview(st, { restore: true, drop: false });
      st.hoverCell = hitCell;
      st.hoverGalleryId = null;
      hitCell.classList.add('is-cell-drop-target');
      if (st.ghostEl) st.ghostEl.classList.remove('is-gal-popout');
      return;
    }

    // C) Another gallery node
    const otherGal = hitOtherGalleryAtClient(e.clientX, e.clientY, st.nodeId);
    if (otherGal) {
      clearGalleryPopoutPreview(st, { restore: true, drop: false });
      st.hoverGalleryId = otherGal.nodeId;
      otherGal.shellEl.classList.add('is-gal-drop-target');
      if (st.ghostEl) st.ghostEl.classList.remove('is-gal-popout');
      return;
    }
    st.hoverGalleryId = null;

    // D) Open canvas / page / container -> live rearrange preview matching workspace!
    if (st.ghostEl) st.ghostEl.classList.add('is-gal-popout');
    updateGalleryPopoutPreview(st, e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', e => finishGalleryReorderDrag(e, false));
  window.addEventListener('pointercancel', e => finishGalleryReorderDrag(e, true));

  window.addEventListener('keydown', e => {
    if (galReorderDrag && e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finishGalleryReorderDrag(null, true);
      return;
    }
    if (!lightboxState) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeGalleryLightbox();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepGalleryLightbox(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepGalleryLightbox(1);
    }
  }, true);
})();

// =========================================================================
// Minimal Frameless Image Editor (Crop / Rotate & Flip / Multi-Split)
// =========================================================================
(() => {
  let cropSession = null;
  let cropDrag = null;
  let splitDrag = null;
  const MIN_SPLIT_GAP = 0.06;

  function evenCuts(count) {
    const n = Math.max(1, Math.round(Number(count) || 1));
    const arr = [];
    for (let i = 1; i < n; i++) arr.push(i / n);
    return arr;
  }

  function cropRectEqual(a, b, eps = 0.0025) {
    if (!a || !b) return false;
    return (
      Math.abs(a.x - b.x) <= eps &&
      Math.abs(a.y - b.y) <= eps &&
      Math.abs(a.w - b.w) <= eps &&
      Math.abs(a.h - b.h) <= eps
    );
  }

  function cutsEqual(a, b, eps = 0.002) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (Math.abs(a[i] - b[i]) > eps) return false;
    }
    return true;
  }

  function captureEditorSnapshot() {
    const s = cropSession;
    return {
      crop: { ...s.crop },
      rotate: s.rotate,
      flipX: s.flipX,
      splitDir: s.splitDir,
      splitRows: s.splitRows,
      splitCols: s.splitCols,
      rowCuts: s.rowCuts.slice(),
      colCuts: s.colCuts.slice()
    };
  }

  function restoreEditorSnapshot(snap) {
    if (!cropSession || !snap) return;
    cropSession.crop = { ...snap.crop };
    cropSession.rotate = snap.rotate;
    cropSession.flipX = Boolean(snap.flipX);
    cropSession.splitDir = snap.splitDir;
    cropSession.splitRows = snap.splitRows;
    cropSession.splitCols = snap.splitCols;
    cropSession.rowCuts = snap.rowCuts.slice();
    cropSession.colCuts = snap.colCuts.slice();
  }

  function pushUndoSnapshot(snap) {
    if (!cropSession || !snap) return;
    cropSession.undoStack.push(snap);
    if (cropSession.undoStack.length > 60) cropSession.undoStack.shift();
    cropSession.redoStack = [];
  }

  function effectiveNatSize() {
    if (!cropSession) return { w: 1, h: 1 };
    const rot = ((cropSession.rotate || 0) % 180 + 180) % 180;
    return rot === 90
      ? { w: cropSession.natH || 1, h: cropSession.natW || 1 }
      : { w: cropSession.natW || 1, h: cropSession.natH || 1 };
  }

  function renderSplitOverlay() {
    const s = cropSession;
    const overlay = $('#icm-split-overlay');
    if (!overlay || !s) return;
    const isSplit = s.mode === 'split';
    overlay.hidden = !isSplit;
    if (!isSplit) {
      overlay.innerHTML = '';
      return;
    }

    const rowBounds = [0, ...s.rowCuts, 1];
    const colBounds = [0, ...s.colCuts, 1];
    let html = '<div class="icm-split-tint" aria-hidden="true"></div>';

    let badgeNum = 1;
    for (let r = 0; r < rowBounds.length - 1; r++) {
      for (let c = 0; c < colBounds.length - 1; c++) {
        const leftPct = (colBounds[c] * 100).toFixed(3);
        const topPct = (rowBounds[r] * 100).toFixed(3);
        html += `<span class="icm-split-badge" style="left:${leftPct}%;top:${topPct}%;">${badgeNum++}</span>`;
      }
    }

    s.rowCuts.forEach((pos, idx) => {
      html += `<div class="icm-split-line is-row" data-icm-split-axis="row" data-icm-split-idx="${idx}" style="top:${(pos * 100).toFixed(3)}%;"></div>`;
    });
    s.colCuts.forEach((pos, idx) => {
      html += `<div class="icm-split-line is-col" data-icm-split-axis="col" data-icm-split-idx="${idx}" style="left:${(pos * 100).toFixed(3)}%;"></div>`;
    });

    overlay.innerHTML = html;
  }

  function syncCropUI() {
    const s = cropSession;
    const modal = $('#image-crop-modal');
    if (!s || !modal) return;
    const box = $('#icm-crop-box');
    const cut = $('#icm-scrim-cut');
    const img = $('#icm-img');
    const stage = $('#icm-stage');
    const vp = $('#icm-viewport');
    const undoBtn = $('#icm-undo');
    const redoBtn = $('#icm-redo');
    const flipBtn = $('#icm-flip');
    const tabCrop = $('#icm-tab-crop');
    const tabSplit = $('#icm-tab-split');
    const trayCrop = modal.querySelector('[data-icm-tray="crop"]');
    const traySplit = modal.querySelector('[data-icm-tray="split"]');
    const rowsStepper = modal.querySelector('[data-icm-stepper="rows"]');
    const colsStepper = modal.querySelector('[data-icm-stepper="cols"]');
    const rowsVal = $('#icm-split-rows-val');
    const colsVal = $('#icm-split-cols-val');

    const isSplit = s.mode === 'split';
    modal.dataset.icmMode = s.mode;
    if (tabCrop) {
      tabCrop.classList.toggle('is-active', !isSplit);
      tabCrop.setAttribute('aria-pressed', !isSplit ? 'true' : 'false');
    }
    if (tabSplit) {
      tabSplit.classList.toggle('is-active', isSplit);
      tabSplit.setAttribute('aria-pressed', isSplit ? 'true' : 'false');
    }
    if (trayCrop) trayCrop.classList.toggle('is-open', !isSplit);
    if (traySplit) traySplit.classList.toggle('is-open', isSplit);
    if (flipBtn) {
      flipBtn.classList.toggle('is-active', Boolean(s.flipX));
      flipBtn.setAttribute('aria-pressed', s.flipX ? 'true' : 'false');
    }

    modal.querySelectorAll('[data-icm-split-dir]').forEach(btn => {
      const active = btn.dataset.icmSplitDir === s.splitDir;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (rowsStepper) rowsStepper.hidden = s.splitDir === 'vertical';
    if (colsStepper) colsStepper.hidden = s.splitDir === 'horizontal';
    if (rowsVal) rowsVal.textContent = String(s.splitRows);
    if (colsVal) colsVal.textContent = String(s.splitCols);

    const leftPct = `${(s.crop.x * 100).toFixed(3)}%`;
    const topPct = `${(s.crop.y * 100).toFixed(3)}%`;
    const widthPct = `${(s.crop.w * 100).toFixed(3)}%`;
    const heightPct = `${(s.crop.h * 100).toFixed(3)}%`;
    const isCropped = s.crop.x > 0.004 || s.crop.y > 0.004 || s.crop.w < 0.996 || s.crop.h < 0.996;

    if (box) {
      box.style.left = leftPct;
      box.style.top = topPct;
      box.style.width = widthPct;
      box.style.height = heightPct;
      box.classList.toggle('is-cropped', isCropped);
    }
    if (cut) {
      cut.style.left = leftPct;
      cut.style.top = topPct;
      cut.style.width = widthPct;
      cut.style.height = heightPct;
    }
    if (img) {
      const sx = s.flipX ? -s.zoom : s.zoom;
      img.style.transform = `scale(${sx.toFixed(2)}, ${s.zoom.toFixed(2)}) rotate(${s.rotate}deg)`;
    }
    const effectiveWhite = s.cardBg === 'white' || (s.isPng && s.cardBg !== 'dark');
    if (stage) {
      stage.classList.toggle('is-surface-white', effectiveWhite);
    }
    if (vp && stage) {
      const ns = effectiveNatSize();
      const availW = Math.max(180, stage.clientWidth || Math.min(window.innerWidth * 0.88, 780));
      const availH = Math.max(160, stage.clientHeight || Math.min(window.innerHeight * 0.72, 540));
      const imgAspect = ns.w / Math.max(1, ns.h);
      let fitW = availW;
      let fitH = fitW / imgAspect;
      if (fitH > availH) {
        fitH = availH;
        fitW = fitH * imgAspect;
      }
      vp.style.width = `${Math.round(fitW)}px`;
      vp.style.height = `${Math.round(fitH)}px`;
    }
    renderSplitOverlay();
    if (undoBtn) undoBtn.disabled = !s.undoStack.length;
    if (redoBtn) redoBtn.disabled = !s.redoStack.length;
  }

  function setEditorMode(mode) {
    if (!cropSession) return;
    const nextMode = mode === 'split' ? 'split' : 'crop';
    if (cropSession.mode === nextMode) return;
    cropSession.mode = nextMode;
    syncCropUI();
  }

  function setSplitDir(dir) {
    const s = cropSession;
    if (!s) return;
    const nextDir = (dir === 'vertical' || dir === 'grid') ? dir : 'horizontal';
    const prevRows = s.splitRows;
    const prevCols = s.splitCols;
    pushUndoSnapshot(captureEditorSnapshot());
    s.splitDir = nextDir;
    if (nextDir === 'horizontal') {
      s.splitRows = Math.max(2, Math.min(8, prevRows >= 2 ? prevRows : 3));
      s.splitCols = 1;
    } else if (nextDir === 'vertical') {
      s.splitRows = 1;
      s.splitCols = Math.max(2, Math.min(8, prevCols >= 2 ? prevCols : 3));
    } else {
      s.splitRows = Math.max(1, Math.min(6, prevRows >= 2 ? prevRows : 2));
      s.splitCols = Math.max(1, Math.min(6, prevCols >= 2 ? prevCols : 2));
      if (s.splitRows * s.splitCols < 2) s.splitCols = 2;
    }
    s.rowCuts = evenCuts(s.splitRows);
    s.colCuts = evenCuts(s.splitCols);
    syncCropUI();
  }

  function stepSplitCount(axis, delta) {
    const s = cropSession;
    if (!s) return;
    const d = Number(delta) || 0;
    if (!d) return;
    const snap = captureEditorSnapshot();
    let changed = false;
    if (axis === 'rows') {
      const minR = s.splitDir === 'grid' ? 1 : 2;
      const maxR = s.splitDir === 'grid' ? 6 : 8;
      let nextR = Math.max(minR, Math.min(maxR, s.splitRows + d));
      if (s.splitDir === 'grid' && nextR * s.splitCols < 2) nextR = 2;
      if (nextR !== s.splitRows) {
        s.splitRows = nextR;
        s.rowCuts = evenCuts(nextR);
        changed = true;
      }
    } else if (axis === 'cols') {
      const minC = s.splitDir === 'grid' ? 1 : 2;
      const maxC = s.splitDir === 'grid' ? 6 : 8;
      let nextC = Math.max(minC, Math.min(maxC, s.splitCols + d));
      if (s.splitDir === 'grid' && s.splitRows * nextC < 2) nextC = 2;
      if (nextC !== s.splitCols) {
        s.splitCols = nextC;
        s.colCuts = evenCuts(nextC);
        changed = true;
      }
    }
    if (changed) {
      pushUndoSnapshot(snap);
      syncCropUI();
    }
  }

  function rotateImageEdit() {
    if (!cropSession) return;
    pushUndoSnapshot(captureEditorSnapshot());
    cropSession.rotate = ((cropSession.rotate || 0) + 90) % 360;
    syncCropUI();
  }

  function flipImageEdit() {
    if (!cropSession) return;
    pushUndoSnapshot(captureEditorSnapshot());
    cropSession.flipX = !cropSession.flipX;
    syncCropUI();
  }

  function undoCropEdit() {
    if (!cropSession || !cropSession.undoStack.length) return;
    cropSession.redoStack.push(captureEditorSnapshot());
    restoreEditorSnapshot(cropSession.undoStack.pop());
    syncCropUI();
  }

  function redoCropEdit() {
    if (!cropSession || !cropSession.redoStack.length) return;
    cropSession.undoStack.push(captureEditorSnapshot());
    restoreEditorSnapshot(cropSession.redoStack.pop());
    syncCropUI();
  }

  function closeImageCropModal() {
    const modal = $('#image-crop-modal');
    cropSession = null;
    cropDrag = null;
    splitDrag = null;
    if (modal) {
      modal.classList.remove('open');
      modal.hidden = true;
    }
    if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive() && typeof window.centerStashFocusView === 'function') {
      window.centerStashFocusView({ animate: true });
    }
  }

  function buildTransformedCanvas(imgEl, s) {
    const natW = imgEl?.naturalWidth || s.natW || 800;
    const natH = imgEl?.naturalHeight || s.natH || 600;
    const rotRight = (((s.rotate || 0) % 180) + 180) % 180 === 90;
    const baseW = rotRight ? natH : natW;
    const baseH = rotRight ? natW : natH;
    const xformCanvas = document.createElement('canvas');
    xformCanvas.width = baseW;
    xformCanvas.height = baseH;
    const xctx = xformCanvas.getContext('2d');
    xctx.translate(baseW / 2, baseH / 2);
    xctx.rotate(((s.rotate || 0) * Math.PI) / 180);
    xctx.scale(s.flipX ? -s.zoom : s.zoom, s.zoom);
    xctx.drawImage(imgEl, -natW / 2, -natH / 2, natW, natH);
    return { canvas: xformCanvas, baseW, baseH };
  }

  function applyImageSplit() {
    const s = cropSession;
    if (!s || typeof applyImageSplitEdit !== 'function') return;
    const imgEl = $('#icm-img');
    if (!imgEl || !imgEl.naturalWidth) {
      if (typeof toast === 'function') toast('Image still loading');
      return;
    }

    const rowBounds = [0, ...s.rowCuts, 1];
    const colBounds = [0, ...s.colCuts, 1];
    const totalPieces = (rowBounds.length - 1) * (colBounds.length - 1);
    if (totalPieces < 2) return;

    const pieces = [];
    try {
      const { canvas: xformCanvas, baseW, baseH } = buildTransformedCanvas(imgEl, s);
      const regionX = Math.max(0, Math.round(s.crop.x * baseW));
      const regionY = Math.max(0, Math.round(s.crop.y * baseH));
      const regionW = Math.max(16, Math.round(s.crop.w * baseW));
      const regionH = Math.max(16, Math.round(s.crop.h * baseH));
      const maxPieceDim = 1200;

      for (let r = 0; r < rowBounds.length - 1; r++) {
        for (let c = 0; c < colBounds.length - 1; c++) {
          const sx = regionX + Math.round(colBounds[c] * regionW);
          const sy = regionY + Math.round(rowBounds[r] * regionH);
          const ex = regionX + Math.round(colBounds[c + 1] * regionW);
          const ey = regionY + Math.round(rowBounds[r + 1] * regionH);
          const sw = Math.max(8, ex - sx);
          const sh = Math.max(8, ey - sy);
          const scale = Math.min(1, maxPieceDim / Math.max(sw, sh));
          const ow = Math.max(8, Math.round(sw * scale));
          const oh = Math.max(8, Math.round(sh * scale));

          const pieceCanvas = document.createElement('canvas');
          pieceCanvas.width = ow;
          pieceCanvas.height = oh;
          const pctx = pieceCanvas.getContext('2d');
          pctx.drawImage(xformCanvas, sx, sy, sw, sh, 0, 0, ow, oh);
          const url = pieceCanvas.toDataURL(s.isPng ? 'image/png' : 'image/jpeg', 0.92);
          pieces.push({ src: url, width: ow, height: oh, row: r, col: c });
        }
      }
    } catch (_) {
      if (typeof toast === 'function') toast('Unable to split external image due to browser security rules');
      return;
    }

    if (pieces.length < 2) return;
    applyImageSplitEdit(s.nodeId, {
      itemId: s.itemId,
      pieces,
      rowCuts: s.rowCuts.slice(),
      colCuts: s.colCuts.slice()
    });
    closeImageCropModal();
  }

  function applyImageCropModal() {
    const s = cropSession;
    if (!s) return;

    const cropUnchanged = cropRectEqual(s.crop, s.initialCrop);
    const xformUnchanged = s.rotate === s.initialRotate && Boolean(s.flipX) === Boolean(s.initialFlipX);
    if (cropUnchanged && xformUnchanged) {
      closeImageCropModal();
      return;
    }

    const isDefaultFrame =
      s.crop.x <= 0.005 && s.crop.y <= 0.005 &&
      s.crop.w >= 0.995 && s.crop.h >= 0.995 &&
      Math.abs(s.zoom - 1) < 0.01 &&
      s.rotate === 0 && !s.flipX;

    if (isDefaultFrame) {
      if (typeof applyImageCropEdit === 'function') {
        applyImageCropEdit(s.nodeId, {
          itemId: s.itemId,
          reset: true,
          cardBg: s.cardBg,
          pad: s.pad,
          width: s.cardW,
          height: s.cardH
        });
      }
      closeImageCropModal();
      return;
    }

    const imgEl = $('#icm-img');
    let exportedUrl = '';
    try {
      const { canvas: xformCanvas, baseW, baseH } = buildTransformedCanvas(imgEl, s);
      const sx = Math.max(0, Math.round(s.crop.x * baseW));
      const sy = Math.max(0, Math.round(s.crop.y * baseH));
      const sw = Math.max(16, Math.round(s.crop.w * baseW));
      const sh = Math.max(16, Math.round(s.crop.h * baseH));

      const maxOut = 1600;
      const scaleOut = Math.min(1, maxOut / Math.max(sw, sh));
      const outW = Math.max(16, Math.round(sw * scaleOut));
      const outH = Math.max(16, Math.round(sh * scaleOut));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const octx = outCanvas.getContext('2d');
      octx.drawImage(xformCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

      exportedUrl = outCanvas.toDataURL(s.isPng ? 'image/png' : 'image/jpeg', 0.92);
    } catch (_) {
      exportedUrl = '';
    }

    if (typeof applyImageCropEdit === 'function') {
      if (exportedUrl) {
        applyImageCropEdit(s.nodeId, {
          itemId: s.itemId,
          nextSrc: exportedUrl,
          origSrc: s.sourceUrl,
          cardBg: s.cardBg,
          pad: s.pad,
          crop: null,
          fit: s.isPng ? 'contain' : undefined,
          width: s.cardW,
          height: s.cardH
        });
      } else {
        applyImageCropEdit(s.nodeId, {
          itemId: s.itemId,
          cardBg: s.cardBg,
          pad: s.pad,
          crop: {
            x: s.crop.x,
            y: s.crop.y,
            w: s.crop.w,
            h: s.crop.h,
            zoom: s.zoom,
            rotate: s.rotate,
            flipX: s.flipX
          },
          width: s.cardW,
          height: s.cardH
        });
      }
    }
    closeImageCropModal();
  }

  window.openImageCropModal = function openImageCropModal(nodeId, itemIdx = 0) {
    const mn = node(nodeId);
    const modal = $('#image-crop-modal');
    if (!mn || !isCanvasMedia(mn) || !modal) return false;
    const pos = positions[mn.id] || nodeSize(mn);
    let entry = null;
    let itemId = null;
    if (isCanvasGallery(mn)) {
      const items = Array.isArray(mn.media?.items) ? mn.media.items : [];
      if (!items.length) return false;
      const safeIdx = Math.max(0, Math.min(items.length - 1, Number(itemIdx) || 0));
      entry = items[safeIdx];
      itemId = entry.id;
    } else if (mn.media?.mediaType === 'image' && mn.media?.src) {
      entry = mn.media;
    } else {
      return false;
    }

    const previewSrc = entry.origSrc || entry.src;
    const isPng = typeof isPngImageSrc === 'function' && (isPngImageSrc(previewSrc) || isPngImageSrc(entry.src));
    const initCrop = entry.crop
      ? { x: entry.crop.x, y: entry.crop.y, w: entry.crop.w, h: entry.crop.h }
      : { x: 0, y: 0, w: 1, h: 1 };
    const initRotate = ((Number(entry.crop?.rotate) || 0) % 360 + 360) % 360;
    const initFlipX = Boolean(entry.crop?.flipX);

    cropSession = {
      nodeId: mn.id,
      itemId,
      sourceUrl: previewSrc,
      isPng,
      mode: 'crop',
      crop: { ...initCrop },
      initialCrop: { ...initCrop },
      zoom: entry.crop?.zoom || 1,
      rotate: initRotate,
      initialRotate: initRotate,
      flipX: initFlipX,
      initialFlipX: initFlipX,
      splitDir: 'horizontal',
      splitRows: 3,
      splitCols: 1,
      rowCuts: evenCuts(3),
      colCuts: [],
      pad: entry.pad !== undefined ? entry.pad : (isPng ? 12 : 0),
      cardBg: entry.cardBg || (isPng ? 'white' : 'auto'),
      cardW: Math.round(pos.width || 300),
      cardH: Math.round(pos.height || 220),
      natW: 800,
      natH: 600,
      undoStack: [],
      redoStack: []
    };

    const img = $('#icm-img');
    if (img) {
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cropSession) return;
        cropSession.natW = img.naturalWidth || 800;
        cropSession.natH = img.naturalHeight || 600;
        syncCropUI();
      };
      img.src = previewSrc;
    }

    modal.hidden = false;
    modal.classList.add('open');
    requestAnimationFrame(() => syncCropUI());
    syncCropUI();
    return true;
  };

  $('#image-crop-modal')?.addEventListener('click', e => {
    if (!cropSession) return;
    const modeBtn = e.target.closest('[data-icm-mode-btn]');
    if (modeBtn) {
      setEditorMode(modeBtn.dataset.icmModeBtn);
      return;
    }
    const dirBtn = e.target.closest('[data-icm-split-dir]');
    if (dirBtn) {
      setSplitDir(dirBtn.dataset.icmSplitDir);
      return;
    }
    const stepBtn = e.target.closest('[data-icm-step]');
    if (stepBtn) {
      const [axis, rawDelta] = String(stepBtn.dataset.icmStep || '').split(':');
      stepSplitCount(axis, Number(rawDelta));
      return;
    }
    if (e.target.closest('[data-icm-act="rotate"]')) {
      rotateImageEdit();
      return;
    }
    if (e.target.closest('[data-icm-act="flip"]')) {
      flipImageEdit();
      return;
    }
    if (e.target.closest('[data-icm-act="split-apply"]')) {
      applyImageSplit();
      return;
    }
    if (e.target.closest('[data-icm-act="undo"]')) {
      undoCropEdit();
      return;
    }
    if (e.target.closest('[data-icm-act="redo"]')) {
      redoCropEdit();
      return;
    }
    // Clicking anywhere outside the viewport and tool pill auto-saves and closes
    if (!e.target.closest('#icm-viewport') && !e.target.closest('.icm-history-pill')) {
      applyImageCropModal();
    }
  });

  $('#icm-viewport')?.addEventListener('pointerdown', e => {
    if (!cropSession || e.button !== 0) return;
    const vp = $('#icm-viewport');
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Split divider drag takes priority when in split mode
    const splitLine = e.target.closest('.icm-split-line');
    if (splitLine && cropSession.mode === 'split') {
      const axis = splitLine.dataset.icmSplitAxis;
      const idx = Number(splitLine.dataset.icmSplitIdx);
      if ((axis === 'row' || axis === 'col') && Number.isFinite(idx)) {
        e.preventDefault();
        e.stopPropagation();
        splitDrag = {
          axis,
          idx,
          pointerId: e.pointerId,
          vpLeft: rect.left,
          vpTop: rect.top,
          vpW: rect.width,
          vpH: rect.height,
          origSnap: captureEditorSnapshot(),
          origCuts: (axis === 'row' ? cropSession.rowCuts : cropSession.colCuts).slice()
        };
      }
      return;
    }

    if (cropSession.mode !== 'crop') return;
    const handleEl = e.target.closest('[data-icm-handle]');
    const boxEl = e.target.closest('#icm-crop-box');
    if (!handleEl && !boxEl) return;
    e.preventDefault();
    cropDrag = {
      mode: handleEl ? handleEl.dataset.icmHandle : 'move',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      vpW: rect.width,
      vpH: rect.height,
      orig: { ...cropSession.crop },
      origSnap: captureEditorSnapshot()
    };
  });

  window.addEventListener('pointermove', e => {
    if (splitDrag && cropSession && e.pointerId === splitDrag.pointerId) {
      const cuts = splitDrag.axis === 'row' ? cropSession.rowCuts : cropSession.colCuts;
      const raw = splitDrag.axis === 'row'
        ? (e.clientY - splitDrag.vpTop) / splitDrag.vpH
        : (e.clientX - splitDrag.vpLeft) / splitDrag.vpW;
      const minPos = splitDrag.idx === 0 ? MIN_SPLIT_GAP : cuts[splitDrag.idx - 1] + MIN_SPLIT_GAP;
      const maxPos = splitDrag.idx === cuts.length - 1 ? 1 - MIN_SPLIT_GAP : cuts[splitDrag.idx + 1] - MIN_SPLIT_GAP;
      cuts[splitDrag.idx] = Math.max(minPos, Math.min(maxPos, raw));
      renderSplitOverlay();
      return;
    }
    if (!cropDrag || !cropSession || e.pointerId !== cropDrag.pointerId) return;
    const dx = (e.clientX - cropDrag.startX) / cropDrag.vpW;
    const dy = (e.clientY - cropDrag.startY) / cropDrag.vpH;
    const o = cropDrag.orig;
    let { x, y, w, h } = o;

    if (cropDrag.mode === 'move') {
      x = Math.max(0, Math.min(1 - w, o.x + dx));
      y = Math.max(0, Math.min(1 - h, o.y + dy));
    } else {
      const m = cropDrag.mode;
      const minSize = 0.08;
      if (m.includes('e')) {
        w = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
      }
      if (m.includes('s')) {
        h = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
      }
      if (m.includes('w')) {
        const nextX = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
        w = o.x + o.w - nextX;
        x = nextX;
      }
      if (m.includes('n')) {
        const nextY = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
        h = o.y + o.h - nextY;
        y = nextY;
      }
    }
    cropSession.crop = { x, y, w, h };
    syncCropUI();
  });

  const endCropDrag = e => {
    if (splitDrag && cropSession) {
      if (e && e.pointerId !== undefined && e.pointerId !== splitDrag.pointerId) return;
      const curCuts = splitDrag.axis === 'row' ? cropSession.rowCuts : cropSession.colCuts;
      if (!cutsEqual(curCuts, splitDrag.origCuts)) {
        pushUndoSnapshot(splitDrag.origSnap);
        syncCropUI();
      }
      splitDrag = null;
      return;
    }
    if (!cropDrag || !cropSession) {
      cropDrag = null;
      splitDrag = null;
      return;
    }
    if (e && e.pointerId !== undefined && e.pointerId !== cropDrag.pointerId) return;
    if (!cropRectEqual(cropSession.crop, cropDrag.orig)) {
      pushUndoSnapshot(cropDrag.origSnap);
      syncCropUI();
    }
    cropDrag = null;
  };
  window.addEventListener('pointerup', endCropDrag);
  window.addEventListener('pointercancel', endCropDrag);

  window.addEventListener('resize', () => {
    if (cropSession) syncCropUI();
  });

  window.addEventListener('keydown', e => {
    if (!cropSession) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      undoCropEdit();
      return;
    }
    if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      redoCropEdit();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      applyImageCropModal();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (cropSession.mode === 'split') applyImageSplit();
      else applyImageCropModal();
    }
  }, true);
})();

// Table Cell Container Item Controls (Pop Out, Remove, Upload, Drag Cell->Cell or Cell->Canvas)
(function initTableCellItemController() {
  let cellItemDrag = null;

  $('#nodes')?.addEventListener('click', e => {
    const actBtn = e.target.closest('[data-tbl-item-act]');
    if (!actBtn) return;
    e.stopPropagation();
    e.preventDefault();
    const act = actBtn.dataset.tblItemAct;
    const itemId = actBtn.dataset.tblItem;
    const nodeId = actBtn.dataset.tblNode;
    const tableKey = actBtn.dataset.tableKey || 'table';
    const row = Number(actBtn.dataset.row);
    const col = Number(actBtn.dataset.col);

    if (act === 'remove') {
      if (removeTableCellItem(nodeId, tableKey, row, col, itemId)) {
        toast('Removed media from cell');
      }
      return;
    }
    if (act === 'popout') {
      const created = popOutTableCellItem(itemId);
      if (created) {
        setSelection([created.id], created.id);
        toast('Popped media out to canvas');
      }
      return;
    }
    if (act === 'pick') {
      const entry = findTableCellItemEntry(itemId);
      if (!entry) return;
      const inp = document.createElement('input');
      inp.type = 'file';
      const k = entry.item.kind;
      inp.accept = k === 'audio' ? 'audio/*,.mp3,.wav,.ogg,.m4a'
        : (k === 'video' ? 'video/*'
          : (k === 'pdf' ? 'application/pdf,.pdf' : 'image/*'));
      inp.multiple = k === 'gallery';
      inp.onchange = () => {
        const files = Array.from(inp.files || []);
        if (!files.length) return;
        const readOne = (f) => new Promise(res => {
          if (!f || f.size > 7 * 1024 * 1024) { res(''); return; }
          const r = new FileReader();
          r.onload = () => res(typeof r.result === 'string' ? r.result : '');
          r.onerror = () => res('');
          r.readAsDataURL(f);
        });
        if (k === 'gallery') {
          Promise.all(files.map(async (f, i) => ({
            id: `gi_${Date.now().toString(36)}_${i}`,
            src: sanitizeImageSrc(await readOne(f)),
            caption: ''
          }))).then(list => {
            const clean = list.filter(it => it.src);
            if (clean.length) updateTableCellItem(itemId, { items: [...(entry.item.items || []), ...clean] });
          });
          return;
        }
        const file = files[0];
        readOne(file).then(dataUrl => {
          if (!dataUrl) { toast('File is too large to embed directly (max 7 MB)'); return; }
          if (k === 'video') updateTableCellItem(itemId, { url: file.name || '', embedUrl: dataUrl, isDirectVideo: true });
          else if (k === 'pdf') updateTableCellItem(itemId, { title: (file.name || '').replace(/\.[^/.]+$/, '').slice(0, 80) || 'PDF Document', src: dataUrl });
          else if (k === 'audio') updateTableCellItem(itemId, { title: (file.name || '').replace(/\.[^/.]+$/, '').slice(0, 80) || 'Audio track', src: sanitizeAudioSrc(dataUrl) });
          else {
            const clean = sanitizeImageSrc(dataUrl);
            if (clean) updateTableCellItem(itemId, { src: clean, fit: isPngImageSrc(clean) ? 'contain' : 'cover' });
          }
        });
      };
      inp.click();
    }
  });

  $('#nodes')?.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const handle = e.target.closest('[data-tbl-item-drag]');
    if (!handle) return;
    e.preventDefault();
    e.stopPropagation();
    const itemId = handle.dataset.tblItemDrag;
    const itemEl = handle.closest('.tbl-cell-item');
    const entry = findTableCellItemEntry(itemId);
    if (!entry || !itemEl) return;
    cellItemDrag = {
      itemId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      fromNodeId: entry.node.id,
      fromTableKey: entry.tableKey,
      fromRow: entry.row,
      fromCol: entry.col,
      kind: entry.item.kind || 'image',
      label: entry.item.title || entry.item.caption || entry.item.kind || 'Media',
      active: false,
      ghost: null,
      hoverCell: null
    };
  });

  window.addEventListener('pointermove', e => {
    if (!cellItemDrag || e.pointerId !== cellItemDrag.pointerId) return;
    cellItemDrag.lastX = e.clientX;
    cellItemDrag.lastY = e.clientY;
    const dist = Math.hypot(e.clientX - cellItemDrag.startX, e.clientY - cellItemDrag.startY);
    if (!cellItemDrag.active) {
      if (dist < 6) return;
      cellItemDrag.active = true;
      const g = document.createElement('div');
      g.className = 'tbl-item-drag-ghost';
      g.textContent = `${cellItemDrag.kind.toUpperCase()} · ${cellItemDrag.label}`;
      document.body.appendChild(g);
      cellItemDrag.ghost = g;
      document.body.classList.add('ls-cursor-grabbing');
      const cellMediaType = typeof normalizeStashMediaType === 'function' ? normalizeStashMediaType(cellItemDrag.kind) : null;
      cellItemDrag.stashMediaType = cellMediaType;
      if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind('media', cellMediaType);
      if (stashDrawerOpen && typeof window.autoOpenStashCategoryForKind === 'function') {
        window.autoOpenStashCategoryForKind('media', cellMediaType);
      }
    }
    if (cellItemDrag.ghost) {
      cellItemDrag.ghost.style.transform = `translate3d(${Math.round(e.clientX + 12)}px, ${Math.round(e.clientY + 12)}px, 0)`;
    }
    const hitStash = typeof hitStashDrawerAtClient === 'function' ? hitStashDrawerAtClient(e.clientX, e.clientY) : false;
    if (hitStash) {
      if (cellItemDrag.hoverCell) {
        cellItemDrag.hoverCell.classList.remove('is-cell-drop-target');
        cellItemDrag.hoverCell = null;
      }
      cellItemDrag.hoverStash = true;
      const cellMT = cellItemDrag.stashMediaType || null;
      if (typeof window.updateDrawerTabDragDwell === 'function') {
        window.updateDrawerTabDragDwell(e.clientX, e.clientY, { itemKind: 'media', mediaType: cellMT });
      }
      const dropFolderId = typeof hitStashFolderAtClient === 'function' ? hitStashFolderAtClient(e.clientX, e.clientY, 'media', cellMT) : null;
      cellItemDrag.hoverStashFolderId = dropFolderId;
      if (typeof setStashDropArmed === 'function') setStashDropArmed(true, { autoOpen: false, folderId: dropFolderId, itemKind: 'media', mediaType: cellMT, ghostHeight: 96 });
      if (typeof scheduleStashEdgeAutoOpen === 'function') scheduleStashEdgeAutoOpen(e.clientX, e.clientY, { itemKind: 'media', mediaType: cellMT });
      if (cellItemDrag.ghost) cellItemDrag.ghost.classList.add('is-over-cell', 'is-over-stash-threshold');
      return;
    }
    cellItemDrag.hoverStash = false;
    cellItemDrag.hoverStashFolderId = null;
    if (cellItemDrag.ghost) cellItemDrag.ghost.classList.remove('is-over-stash-threshold');
    if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
    if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
    if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
    const hitCell = typeof hitTableCellAtClient === 'function' ? hitTableCellAtClient(e.clientX, e.clientY, null) : null;
    if (cellItemDrag.hoverCell && cellItemDrag.hoverCell !== hitCell) {
      cellItemDrag.hoverCell.classList.remove('is-cell-drop-target');
    }
    cellItemDrag.hoverCell = hitCell;
    if (hitCell) {
      hitCell.classList.add('is-cell-drop-target');
      if (cellItemDrag.ghost) cellItemDrag.ghost.classList.add('is-over-cell');
    } else if (cellItemDrag.ghost) {
      cellItemDrag.ghost.classList.remove('is-over-cell');
    }
  });

  const endCellItemDrag = (e, cancel = false) => {
    if (!cellItemDrag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== cellItemDrag.pointerId) return;
    const st = cellItemDrag;
    cellItemDrag = null;
    document.body.classList.remove('ls-cursor-grabbing');
    const keepGhostForStash = !cancel && st.active && st.hoverStash && st.ghost;
    if (st.ghost && !keepGhostForStash) st.ghost.remove();
    clearTableCellDropTargets();
    if (typeof window.setActiveDragItemKind === 'function') window.setActiveDragItemKind(null, null);
    if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
    if (typeof cancelStashEdgeAutoOpen === 'function') cancelStashEdgeAutoOpen();
    if (typeof setStashDropArmed === 'function') setStashDropArmed(false);
    if (cancel || !st.active) {
      if (st.ghost && keepGhostForStash) st.ghost.remove();
      return;
    }

    if (st.hoverStash && typeof stashTableCellItem === 'function') {
      const activeScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
      const activeF = typeof window.getActiveStashFolderId === 'function' ? window.getActiveStashFolderId() : null;
      const candidateFolderId = st.hoverStashFolderId
        || (activeF && typeof isFolderCompatibleWithKind === 'function' && isFolderCompatibleWithKind(activeF, 'media', st.stashMediaType, activeScope) ? activeF : null)
        || undefined;
      let duplicateExisting = null;
      const saved = (activeScope === 'library' && typeof copyTableCellItemToLibrary === 'function')
        ? copyTableCellItemToLibrary(st.itemId, { folderId: candidateFolderId, onDuplicate: ex => { duplicateExisting = ex; } })
        : stashTableCellItem(st.itemId, { copy: Boolean(e && e.altKey), folderId: candidateFolderId });
      if (saved) {
        const actualFolderId = saved.folderId;
        if (st.ghost && typeof window.settleGhostToStash === 'function') {
          window.settleGhostToStash(st.ghost, actualFolderId, saved.id);
        } else if (st.ghost) {
          st.ghost.remove();
        }
        const fName = actualFolderId && typeof getStashFolder === 'function' ? (getStashFolder(actualFolderId, activeScope)?.name || '') : '';
        toast(activeScope === 'library'
          ? `Saved copy of "${saved.title}" to ${fName ? `"${fName}"` : 'Library'}`
          : `Saved "${saved.title}" to ${fName ? `"${fName}"` : 'shelf'}`);
      } else if (duplicateExisting) {
        toast('Already in Library');
        if (st.ghost && typeof window.settleGhostToStash === 'function') {
          window.settleGhostToStash(st.ghost, duplicateExisting.folderId, duplicateExisting.id);
        } else if (st.ghost) {
          st.ghost.remove();
        }
      } else if (st.ghost) {
        st.ghost.remove();
      }
      return;
    }

    if (st.hoverCell) {
      const toNodeId = st.hoverCell.dataset.tableCell;
      const toTableKey = st.hoverCell.dataset.tableKey || 'table';
      const toRow = Number(st.hoverCell.dataset.row);
      const toCol = Number(st.hoverCell.dataset.col);
      const moved = moveTableCellItem(st.itemId, toNodeId, toTableKey, toRow, toCol);
      if (moved) toast('Moved media to cell');
      return;
    }

    // Dropped outside any table cell -> pop out onto canvas as a full standalone media node!
    if (typeof isFreeformMode === 'function' && isFreeformMode()) {
      const w = screenToWorld(st.lastX, st.lastY);
      const wOff = (st.kind === 'video' || st.kind === 'pdf' || st.kind === 'embed') ? 190 : 150;
      const hOff = st.kind === 'audio' ? 80 : 110;
      const created = popOutTableCellItem(st.itemId, Math.round(w.x - wOff), Math.round(w.y - hOff));
      if (created) {
        setSelection([created.id], created.id);
        toast('Popped media out to canvas');
      }
    }
  };
  window.addEventListener('pointerup', e => endCellItemDrag(e, false));
  window.addEventListener('pointercancel', e => endCellItemDrag(e, true));
})();

/* =========================================================================
   Right-Side Holding Drawer Controller (Minimalist + Tactile File Sifting)
   ========================================================================= */
function hitStashDrawerAtClient(clientX, clientY) {
  const drawer = $('#stash-drawer');
  const toggle = $('#stash-drawer-toggle');
  if (drawer && drawer.classList.contains('open')) {
    const r = drawer.getBoundingClientRect();
    if (clientX >= r.left - 8 && clientX <= r.right + 4 && clientY >= r.top && clientY <= r.bottom) return true;
  }
  if (toggle && !toggle.classList.contains('is-hidden')) {
    const tr = toggle.getBoundingClientRect();
    if (clientX >= tr.left - 12 && clientX <= tr.right + 12 && clientY >= tr.top - 12 && clientY <= tr.bottom + 12) return true;
  }
  // Right-edge reveal strip during active drags so pulling to the edge reliably reaches the Shelf
  if (!pageReadingMode && clientX >= window.innerWidth - 36 && clientY >= 0 && clientY <= window.innerHeight) {
    return true;
  }
  return false;
}

let stashEdgeAutoOpenTimer = 0;
function cancelStashEdgeAutoOpen() {
  if (stashEdgeAutoOpenTimer) {
    clearTimeout(stashEdgeAutoOpenTimer);
    stashEdgeAutoOpenTimer = 0;
  }
}
window.cancelStashEdgeAutoOpen = cancelStashEdgeAutoOpen;

function scheduleStashEdgeAutoOpen(clientX, clientY, opts = {}) {
  if (stashDrawerOpen || (typeof pageReadingMode !== 'undefined' && pageReadingMode)) {
    cancelStashEdgeAutoOpen();
    return;
  }
  const toggle = $('#stash-drawer-toggle');
  let overToggle = false;
  if (toggle && !toggle.classList.contains('is-hidden')) {
    const tr = toggle.getBoundingClientRect();
    overToggle = clientX >= tr.left - 12 && clientX <= tr.right + 12 && clientY >= tr.top - 12 && clientY <= tr.bottom + 12;
  }
  const nearRightEdge = clientX >= window.innerWidth - 36 && clientY >= 0 && clientY <= window.innerHeight;
  if (!overToggle && !nearRightEdge) {
    cancelStashEdgeAutoOpen();
    return;
  }
  if (stashEdgeAutoOpenTimer) return;
  stashEdgeAutoOpenTimer = setTimeout(() => {
    stashEdgeAutoOpenTimer = 0;
    if (!stashDrawerOpen && !(typeof pageReadingMode !== 'undefined' && pageReadingMode)) {
      openStashDrawer();
      const itemKind = opts.itemKind || activeCanvasDragKind;
      const itemMediaType = opts.mediaType !== undefined ? opts.mediaType : activeCanvasDragMediaType;
      if (itemKind && typeof window.autoOpenStashCategoryForKind === 'function') {
        window.autoOpenStashCategoryForKind(itemKind, itemMediaType);
      }
    }
  }, 160);
}
window.scheduleStashEdgeAutoOpen = scheduleStashEdgeAutoOpen;

let activeCanvasDragKind = null;
let activeCanvasDragMediaType = null;
function setActiveDragItemKind(kind, mediaType = null) {
  activeCanvasDragKind = kind || null;
  activeCanvasDragMediaType = kind ? (mediaType || null) : null;
}
window.setActiveDragItemKind = setActiveDragItemKind;

function patchHydratedMediaDOM() {
  if (typeof document === 'undefined' || typeof getCachedMediaBlobUrl !== 'function') return;
  document.querySelectorAll('[data-idb-src]').forEach(el => {
    const ref = el.getAttribute('data-idb-src');
    if (!ref) return;
    const url = getCachedMediaBlobUrl(ref);
    if (!url) return;
    if (el.getAttribute('src') !== url) {
      el.setAttribute('src', url);
      el.classList.remove('is-broken');
      el.parentElement?.classList.remove('has-broken-img');
    }
  });
  document.querySelectorAll('[data-idb-href]').forEach(el => {
    const ref = el.getAttribute('data-idb-href');
    if (!ref) return;
    const url = getCachedMediaBlobUrl(ref);
    if (!url) return;
    if (el.getAttribute('href') !== url) el.setAttribute('href', url);
  });
}
window.patchHydratedMediaDOM = patchHydratedMediaDOM;

function hitStashFolderAtClient(clientX, clientY, itemKind = null, mediaType = null) {
  const drawer = $('#stash-drawer');
  if (!drawer || !drawer.classList.contains('open')) return null;
  const checkKind = itemKind || activeCanvasDragKind;
  const checkMediaType = mediaType !== null ? mediaType : activeCanvasDragMediaType;
  const scope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
  const targets = Array.from(drawer.querySelectorAll('[data-folder-drop-id]'));
  // Prefer deepest/smallest matching compatible hit box
  let best = null;
  let bestArea = Infinity;
  for (const el of targets) {
    const fid = el.dataset.folderDropId;
    if (!fid || fid === '__root__') continue;
    if (checkKind && typeof isFolderCompatibleWithKind === 'function' && !isFolderCompatibleWithKind(fid, checkKind, checkMediaType, scope)) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      const area = r.width * r.height;
      if (area < bestArea) {
        bestArea = area;
        best = fid;
      }
    }
  }
  return best;
}

function clearStashFolderDropHighlights() {
  const drawer = $('#stash-drawer');
  if (!drawer) return;
  drawer.classList.remove('is-targeting-folder');
  drawer.querySelectorAll('.is-folder-drop-target').forEach(el => el.classList.remove('is-folder-drop-target'));
}

let stashDrawerOpen = false;
function openStashDrawer() {
  const drawer = $('#stash-drawer');
  const toggle = $('#stash-drawer-toggle');
  if (!drawer) return;
  stashDrawerOpen = true;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  if (toggle) {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.classList.add('is-hidden', 'is-open');
  }
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
}

function closeStashDrawer() {
  const drawer = $('#stash-drawer');
  const toggle = $('#stash-drawer-toggle');
  if (!drawer) return;
  stashDrawerOpen = false;
  drawer.classList.remove('open');
  drawer.classList.remove('is-drop-armed');
  drawer.classList.remove('is-edge-crossing');
  drawer.classList.remove('is-open-folder-drop');
  drawer.classList.remove('is-library-incompatible');
  if (typeof window.clearDrawerTabDragDwell === 'function') window.clearDrawerTabDragDwell();
  if (typeof window.stopDrawerMediaPreview === 'function') window.stopDrawerMediaPreview();
  if (typeof window.closeMediaPickerSession === 'function') window.closeMediaPickerSession({ silent: true });
  clearStashFolderDropHighlights();
  if (typeof window.syncMinimalIncomingDropSlot === 'function') window.syncMinimalIncomingDropSlot(false, 0);
  drawer.setAttribute('aria-hidden', 'true');
  const optsPop = $('#stash-options-popover');
  const optsBtn = $('#stash-btn-options');
  if (optsPop) optsPop.hidden = true;
  if (optsBtn) optsBtn.setAttribute('aria-expanded', 'false');
  if (typeof window.collapseStashCarouselDrawers === 'function') window.collapseStashCarouselDrawers();
  if (toggle) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.classList.remove('is-hidden', 'is-open');
    toggle.classList.remove('is-drop-armed');
  }
}

function setStashDropArmed(armed, opts = {}) {
  const drawer = $('#stash-drawer');
  const toggle = $('#stash-drawer-toggle');
  const dropLabel = $('#stash-drop-label');
  const itemKind = opts.itemKind || activeCanvasDragKind;
  const itemMediaType = opts.mediaType !== undefined ? opts.mediaType : activeCanvasDragMediaType;
  const scope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
  const isLibraryIncompat = Boolean(armed && scope === 'library' && itemKind && itemKind !== 'media');
  if (armed && itemKind) {
    activeCanvasDragKind = itemKind;
    activeCanvasDragMediaType = itemMediaType || null;
  }
  if (armed && opts.autoOpen && !stashDrawerOpen && !(typeof pageReadingMode !== 'undefined' && pageReadingMode)) {
    openStashDrawer();
  }
  if (armed && !isLibraryIncompat && stashDrawerOpen && itemKind && typeof window.autoOpenStashCategoryForKind === 'function') {
    window.autoOpenStashCategoryForKind(itemKind, itemMediaType);
  }
  if (drawer) {
    drawer.classList.toggle('is-drop-armed', Boolean(armed));
    drawer.classList.toggle('is-library-incompatible', isLibraryIncompat);
  }
  if (dropLabel) {
    if (isLibraryIncompat) {
      dropLabel.textContent = 'Media only in Library — hover Shelf tab';
    } else if (scope === 'library') {
      dropLabel.textContent = 'Drop to save copy to Library';
    } else {
      dropLabel.textContent = 'Drop to move to Shelf';
    }
  }
  if (toggle) toggle.classList.toggle('is-drop-armed', Boolean(armed));
  clearStashFolderDropHighlights();
  let targetedSubfolder = false;
  if (armed && !isLibraryIncompat && opts.folderId && drawer) {
    const validTarget = !itemKind || typeof isFolderCompatibleWithKind !== 'function' || isFolderCompatibleWithKind(opts.folderId, itemKind, itemMediaType, scope);
    if (validTarget) {
      const match = drawer.querySelector(`[data-folder-drop-id="${opts.folderId.replace(/"/g, '\\"')}"]`);
      if (match) {
        match.classList.add('is-folder-drop-target');
        drawer.classList.add('is-targeting-folder');
        targetedSubfolder = true;
      }
    }
  }
  const isMinimalOpenFolder = Boolean(
    armed &&
    !isLibraryIncompat &&
    !targetedSubfolder &&
    drawer &&
    drawer.dataset.drawerStyle === 'minimal' &&
    typeof window.getActiveStashFolderId === 'function' &&
    window.getActiveStashFolderId()
  );
  if (drawer) drawer.classList.toggle('is-open-folder-drop', isMinimalOpenFolder);
  if (typeof window.syncMinimalIncomingDropSlot === 'function') {
    window.syncMinimalIncomingDropSlot(isMinimalOpenFolder, opts.ghostHeight || 96);
  }
}

(function initStashDrawerController() {
  const drawer = $('#stash-drawer');
  const toggle = $('#stash-drawer-toggle');
  const closeBtn = $('#stash-btn-close');
  const optionsBtn = $('#stash-btn-options');
  const optionsPopover = $('#stash-options-popover');
  const drawerTitleEl = $('#stash-drawer-title');
  const scopeSwitchEl = $('#stash-scope-switch');
  const scopeShelfBtn = $('#stash-scope-shelf');
  const scopeShelfBadgeEl = $('#stash-scope-shelf-badge');
  const scopeLibraryBtn = $('#stash-scope-library');
  const uploadBtn = $('#stash-btn-upload');
  const uploadInput = $('#stash-upload-input');
  const pickerBarEl = $('#stash-picker-bar');
  const pickerTitleEl = $('#stash-picker-title');
  const pickerCloseBtn = $('#stash-picker-close');
  const pickerDeviceBtn = $('#stash-picker-device-btn');
  const pickerHintEl = $('#stash-picker-hint');
  const searchInput = $('#stash-search-input');
  const viewSwitchEl = $('#stash-view-switch');
  const sizeSwitchEl = $('#stash-grid-size-switch');
  const rootTabsEl = $('#stash-root-tabs');
  const foldersTabBtn = $('#stash-tab-folders');
  const viewAllBtn = $('#stash-btn-view-all');
  const crumbsEl = $('#stash-breadcrumbs');
  const newFolderBtn = $('#stash-btn-new-folder');
  const body = $('#stash-drawer-body');
  const rail = $('#stash-sift-rail');
  const prevBtn = $('#stash-sift-prev');
  const nextBtn = $('#stash-sift-next');
  const statusEl = $('#stash-sift-status');
  const countEl = $('#stash-drawer-count');
  const toggleCountEl = $('#stash-toggle-count');
  if (!drawer || !body) return;

  const DRAWER_SCOPE_PREF_KEY = 'dimensionelle.drawerScope.v1';
  let activeDrawerScope = 'shelf';
  try {
    const savedScope = typeof localStorage !== 'undefined' && localStorage.getItem(DRAWER_SCOPE_PREF_KEY);
    if (savedScope === 'library' || savedScope === 'shelf') activeDrawerScope = savedScope;
  } catch (_) {}

  const navByScope = {
    shelf: { activeFolderId: null, openCabinetId: null, cabinetSubFolderId: null, viewAll: false },
    library: { activeFolderId: null, openCabinetId: null, cabinetSubFolderId: null, viewAll: false }
  };

  let pickerSession = null; // { targetKind, nodeId, blockId, field, mediaType, accept, multiple, title, onDeviceUpload }
  let tabDwellScope = null;
  let tabDwellTimer = 0;

  function setOptionsOpen(open) {
    if (!optionsPopover || !optionsBtn) return;
    optionsPopover.hidden = !open;
    optionsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      if (typeof window.syncStashCarouselDrawers === 'function') {
        window.syncStashCarouselDrawers({ resetOpen: true });
      }
    } else if (typeof window.collapseStashCarouselDrawers === 'function') {
      window.collapseStashCarouselDrawers();
    }
  }

  let activeFolderId = null;     // null = root category shelf
  let openCabinetId = null;      // null = all paper drawers shut (or clicked drawer ID)
  let cabinetSubFolderId = null; // optional subfolder open inside active cabinet drawer
  let renamingFolderId = null;
  let renamingItemId = null;
  let searchQuery = '';
  let activeSiftIdx = 0;
  let hoveredSiftIdx = -1;
  let wheelLock = 0;
  let dragOutState = null;
  let suppressNextClick = false;
  let siftDragOffsetY = 0;
  let minNavDir = 'none'; // 'in' | 'out' | 'none' for directional Minimalist folder transitions

  // Lightweight inline preview playback state (audio & video inside Shelf/Library BEFORE Focus mode)
  const drawerAudio = {
    el: null,
    itemId: null,
    scope: null,
    srcRaw: '',
    playing: false,
    loading: false,
    currentTime: 0,
    duration: 0,
    pendingSeekRatio: null,
    token: 0
  };
  let drawerAudioScrubDrag = null; // { seekEl, cardEl, itemId, scope, pointerId, ratio, isNative }
  let drawerVideoPreview = null; // { itemId, scope, url, isDirectVideo }

  function formatDrawerTime(sec) {
    const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function getDrawerItemSavedDuration(item) {
    if (!item) return 0;
    const dMeta = Number(item.meta?.duration);
    if (Number.isFinite(dMeta) && dMeta > 0) return dMeta;
    const root = Array.isArray(item.nodes)
      ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
      : null;
    const dMedia = Number(root?.media?.duration);
    if (Number.isFinite(dMedia) && dMedia > 0) return dMedia;
    const dTrack = Number(root?.media?.tracks?.[0]?.duration);
    if (Number.isFinite(dTrack) && dTrack > 0) return dTrack;
    return 0;
  }

  function applyDrawerAudioScrubFromClientX(drag, clientX, commit = false) {
    if (!drag || !drag.seekEl) return;
    const rect = drag.seekEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    drag.ratio = ratio;
    const pct = ratio * 100;
    const isActiveTrack = drawerAudio.itemId === drag.itemId && drawerAudio.scope === drag.scope;
    const item = curItems(drag.scope).find(it => it && it.id === drag.itemId) || null;
    const knownDur = (isActiveTrack && drawerAudio.duration > 0)
      ? drawerAudio.duration
      : getDrawerItemSavedDuration(item);
    const displayTime = knownDur > 0 ? ratio * knownDur : 0;

    if (drag.isNative) {
      const stage = drag.cardEl?.querySelector('.stash-min-card-stage') || drag.seekEl.closest('.stash-min-card-stage');
      if (stage) {
        stage.querySelectorAll('.card-audio-seek-fill').forEach(f => { f.style.width = `${pct.toFixed(2)}%`; });
        stage.querySelectorAll('.card-audio-seek-thumb').forEach(t => { t.style.left = `${pct.toFixed(2)}%`; });
        if (typeof syncWaveformBars === 'function') {
          stage.querySelectorAll('[data-audio-seek]').forEach(sk => syncWaveformBars(sk, pct));
        }
        stage.querySelectorAll('[data-audio-cur]').forEach(c => { c.textContent = formatDrawerTime(displayTime); });
      }
    } else {
      const bar = drag.seekEl.closest('.stash-inline-audio-bar');
      if (bar) {
        const fill = bar.querySelector('.stash-inline-audio-fill');
        const timeEl = bar.querySelector('.stash-inline-audio-time');
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
        if (timeEl && knownDur > 0) {
          timeEl.textContent = `${formatDrawerTime(displayTime)} / ${formatDrawerTime(knownDur)}`;
        }
      }
    }

    if (commit) {
      if (isActiveTrack && drawerAudio.el) {
        if (drawerAudio.duration > 0) {
          const targetT = ratio * drawerAudio.duration;
          try { drawerAudio.el.currentTime = targetT; } catch (_) {}
          drawerAudio.currentTime = targetT;
          syncDrawerAudioPreviewDOM();
        } else {
          drawerAudio.pendingSeekRatio = ratio;
        }
      } else if (item) {
        toggleDrawerAudioPlayback(item, drag.scope, { startRatio: ratio });
      }
    }
  }

  function ensureDrawerAudioEl() {
    if (drawerAudio.el) return drawerAudio.el;
    if (typeof Audio === 'undefined') return null;
    const a = new Audio();
    a.preload = 'metadata';
    a.addEventListener('loadedmetadata', () => {
      drawerAudio.duration = Number.isFinite(a.duration) ? a.duration : 0;
      if (drawerAudio.pendingSeekRatio !== null && drawerAudio.duration > 0) {
        const targetT = drawerAudio.pendingSeekRatio * drawerAudio.duration;
        drawerAudio.pendingSeekRatio = null;
        try { a.currentTime = targetT; } catch (_) {}
        drawerAudio.currentTime = targetT;
      }
      syncDrawerAudioPreviewDOM();
    });
    a.addEventListener('timeupdate', () => {
      if (drawerAudioScrubDrag && drawerAudioScrubDrag.itemId === drawerAudio.itemId && drawerAudioScrubDrag.scope === drawerAudio.scope) {
        return;
      }
      drawerAudio.currentTime = a.currentTime || 0;
      if (Number.isFinite(a.duration) && a.duration > 0) drawerAudio.duration = a.duration;
      syncDrawerAudioPreviewDOM();
    });
    a.addEventListener('play', () => {
      drawerAudio.playing = true;
      drawerAudio.loading = false;
      syncDrawerAudioPreviewDOM();
    });
    a.addEventListener('pause', () => {
      drawerAudio.playing = false;
      syncDrawerAudioPreviewDOM();
    });
    a.addEventListener('ended', () => {
      drawerAudio.playing = false;
      drawerAudio.currentTime = 0;
      syncDrawerAudioPreviewDOM();
    });
    a.addEventListener('error', () => {
      drawerAudio.playing = false;
      drawerAudio.loading = false;
      syncDrawerAudioPreviewDOM();
      if (drawerAudio.itemId && typeof toast === 'function') toast('Could not play audio preview');
    });
    drawerAudio.el = a;
    return a;
  }

  function stopDrawerAudioPreview(opts = {}) {
    drawerAudio.token++;
    if (drawerAudio.el) {
      try {
        drawerAudio.el.pause();
        if (opts.clearSrc !== false) drawerAudio.el.removeAttribute('src');
      } catch (_) {}
    }
    const hadActive = Boolean(drawerAudio.itemId);
    drawerAudio.itemId = null;
    drawerAudio.scope = null;
    drawerAudio.srcRaw = '';
    drawerAudio.playing = false;
    drawerAudio.loading = false;
    drawerAudio.currentTime = 0;
    drawerAudio.duration = 0;
    drawerAudio.pendingSeekRatio = null;
    if (hadActive && !opts.silent) {
      if (opts.rerender) renderStashDrawer();
      else syncDrawerAudioPreviewDOM();
    }
  }

  function stopDrawerVideoPreview(opts = {}) {
    if (!drawerVideoPreview) return;
    drawerVideoPreview = null;
    if (!opts.silent) renderStashDrawer();
  }

  function stopDrawerMediaPreview(opts = {}) {
    stopDrawerAudioPreview({ silent: opts.silent, rerender: false });
    if (drawerVideoPreview) {
      drawerVideoPreview = null;
      if (!opts.silent && opts.rerender) renderStashDrawer();
    }
  }
  window.stopDrawerMediaPreview = stopDrawerMediaPreview;

  async function resolvePlayableDrawerMediaUrl(rawRef) {
    const raw = typeof rawRef === 'string' ? rawRef.trim() : '';
    if (!raw) return '';
    if (typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw)) {
      let cached = typeof getCachedMediaBlobUrl === 'function' ? getCachedMediaBlobUrl(raw) : '';
      if (cached) return cached;
      const bid = typeof extractIdbBlobId === 'function' ? extractIdbBlobId(raw) : '';
      if (!bid) return '';
      if (typeof hydrateMediaBlob === 'function') {
        cached = await hydrateMediaBlob(bid);
        if (cached) return cached;
      }
      // If hydration was already in flight, poll briefly for cached object URL
      for (let i = 0; i < 12; i++) {
        await new Promise(r => setTimeout(r, 90));
        cached = typeof getCachedMediaBlobUrl === 'function' ? getCachedMediaBlobUrl(raw) : '';
        if (cached) return cached;
      }
      return '';
    }
    return raw;
  }

  function getDrawerItemAudioSrc(item) {
    if (!item || item.kind !== 'media') return '';
    const root = Array.isArray(item.nodes)
      ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
      : null;
    const m = root?.media || item.meta || {};
    if ((m.mediaType || item.meta?.mediaType) !== 'audio') return '';
    if (m.src) return String(m.src);
    if (Array.isArray(m.tracks) && m.tracks[0]?.src) return String(m.tracks[0].src);
    return item.meta?.src ? String(item.meta.src) : '';
  }

  function getDrawerItemVideoInfo(item) {
    if (!item || item.kind !== 'media') return null;
    const root = Array.isArray(item.nodes)
      ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
      : null;
    const m = root?.media || item.meta || {};
    if ((m.mediaType || item.meta?.mediaType) !== 'video') return null;
    const raw = String(m.embedUrl || m.src || m.url || item.meta?.src || '').trim();
    if (!raw) return null;
    const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
    const isDirect = Boolean(
      m.isDirectVideo
      || isIdb
      || raw.startsWith('data:video/')
      || raw.startsWith('blob:')
      || /\.(mp4|webm|mov|m4v|ogv)(\?.*|#.*)?$/i.test(raw)
    );
    let finalUrl = raw;
    if (!isDirect && typeof parseVideoEmbedUrl === 'function') {
      const parsed = parseVideoEmbedUrl(raw);
      if (parsed && parsed.embedUrl) {
        finalUrl = parsed.embedUrl;
        if (parsed.isDirectVideo) return { raw, url: finalUrl, isDirectVideo: true };
      }
    }
    return { raw, url: finalUrl, isDirectVideo: isDirect };
  }

  const nativeAudioPlaySVG = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.4 3.6a.6.6 0 0 1 .9-.52l6.4 3.8a.6.6 0 0 1 0 1.04l-6.4 3.8a.6.6 0 0 1-.9-.52V3.6Z"/></svg>';
  const nativeAudioPauseSVG = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4.6" y="3.6" width="2.5" height="8.8" rx="0.8"/><rect x="8.9" y="3.6" width="2.5" height="8.8" rx="0.8"/></svg>';

  function syncDrawerAudioPreviewDOM() {
    if (!body) return;
    body.querySelectorAll('[data-stash-id]').forEach(cardEl => {
      const sid = cardEl.dataset.stashId;
      const isThis = Boolean(drawerAudio.itemId && drawerAudio.itemId === sid && drawerAudio.scope === curScope());
      const isPlaying = isThis && drawerAudio.playing;
      const dur = isThis && drawerAudio.duration > 0 ? drawerAudio.duration : 0;
      const pct = dur > 0 ? Math.max(0, Math.min(100, (drawerAudio.currentTime / dur) * 100)) : 0;

      cardEl.classList.toggle('is-audio-active', isThis);
      cardEl.classList.toggle('is-audio-playing', isPlaying);

      // Sync fallback play button (Paper Folders, Bird's-Eye, Paper Drawers)
      const btn = cardEl.querySelector('[data-stash-act="toggle-play"][data-media-kind="audio"]');
      if (btn) {
        btn.innerHTML = isPlaying ? pauseMiniSVG : playMiniSVG;
        btn.title = isPlaying ? 'Pause' : 'Play preview';
        btn.setAttribute('aria-label', btn.title);
        btn.classList.toggle('is-playing', isPlaying);
      }

      // Sync native Minimalist canvas replica audio player controls directly
      const stage = cardEl.querySelector('.stash-min-card-stage');
      const hasNativeSeek = Boolean(stage && stage.querySelector('[data-audio-seek]'));
      if (stage) {
        stage.querySelectorAll('.node.cm-kind-audio, .card-audio-block').forEach(el => {
          el.classList.toggle('is-playing', isPlaying);
        });
        stage.querySelectorAll('[data-audio-act="play"]').forEach(nBtn => {
          if (nBtn.classList.contains('cm-vs-toggle')) {
            nBtn.classList.toggle('pause', isPlaying);
            nBtn.classList.toggle('play', !isPlaying);
          } else {
            nBtn.innerHTML = isPlaying ? nativeAudioPauseSVG : nativeAudioPlaySVG;
          }
          nBtn.title = isPlaying ? 'Pause' : 'Play';
          nBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
        });
        const isScrubbingThis = Boolean(drawerAudioScrubDrag && drawerAudioScrubDrag.itemId === sid && drawerAudioScrubDrag.scope === curScope());
        if (isThis) {
          cardEl.dataset.wasDrawerAudio = '1';
          if (!isScrubbingThis) {
            stage.querySelectorAll('.card-audio-seek-fill').forEach(f => { f.style.width = `${pct.toFixed(2)}%`; });
            stage.querySelectorAll('.card-audio-seek-thumb').forEach(t => { t.style.left = `${pct.toFixed(2)}%`; });
            if (typeof syncWaveformBars === 'function') {
              stage.querySelectorAll('[data-audio-seek]').forEach(sk => syncWaveformBars(sk, pct));
            }
            stage.querySelectorAll('[data-audio-cur]').forEach(c => { c.textContent = formatDrawerTime(drawerAudio.currentTime); });
          }
          if (dur > 0) {
            stage.querySelectorAll('[data-audio-dur]').forEach(d => { d.textContent = formatDrawerTime(dur); });
          }
        } else if (cardEl.dataset.wasDrawerAudio === '1') {
          delete cardEl.dataset.wasDrawerAudio;
          stage.querySelectorAll('.card-audio-seek-fill').forEach(f => { f.style.width = '0%'; });
          stage.querySelectorAll('.card-audio-seek-thumb').forEach(t => { t.style.left = '0%'; });
          if (typeof syncWaveformBars === 'function') {
            stage.querySelectorAll('[data-audio-seek]').forEach(sk => syncWaveformBars(sk, 0));
          }
          stage.querySelectorAll('[data-audio-cur]').forEach(c => { c.textContent = '0:00'; });
        }
      }

      // Sync compact inline scrub bar (only when card does NOT already have a native seek bar)
      const bar = cardEl.querySelector('.stash-inline-audio-bar');
      if (bar) {
        bar.hidden = !isThis || hasNativeSeek;
        if (isThis && !hasNativeSeek) {
          const fill = bar.querySelector('.stash-inline-audio-fill');
          const timeEl = bar.querySelector('.stash-inline-audio-time');
          if (fill) fill.style.width = `${pct.toFixed(1)}%`;
          if (timeEl) {
            timeEl.textContent = dur > 0
              ? `${formatDrawerTime(drawerAudio.currentTime)} / ${formatDrawerTime(dur)}`
              : (drawerAudio.loading ? 'Loading…' : formatDrawerTime(drawerAudio.currentTime));
          }
        }
      }
    });
  }

  async function toggleDrawerAudioPlayback(item, scope = curScope(), opts = {}) {
    if (!item) return;
    const rawSrc = getDrawerItemAudioSrc(item);
    if (!rawSrc) {
      toast('No audio source attached yet');
      return;
    }
    // Pause any active video preview so only one preview plays at a time
    if (drawerVideoPreview) stopDrawerVideoPreview({ silent: false });
    const audioEl = ensureDrawerAudioEl();
    if (!audioEl) {
      toast('Audio playback unavailable');
      return;
    }
    const startRatio = Number.isFinite(opts.startRatio) ? Math.max(0, Math.min(1, opts.startRatio)) : null;
    const isSame = drawerAudio.itemId === item.id && drawerAudio.scope === scope;
    if (isSame) {
      if (startRatio !== null) {
        if (drawerAudio.duration > 0) {
          const targetT = startRatio * drawerAudio.duration;
          try { audioEl.currentTime = targetT; } catch (_) {}
          drawerAudio.currentTime = targetT;
        } else {
          drawerAudio.pendingSeekRatio = startRatio;
        }
        syncDrawerAudioPreviewDOM();
        return;
      }
      if (drawerAudio.playing) {
        audioEl.pause();
      } else {
        try {
          await audioEl.play();
        } catch (_) {
          toast('Could not start audio playback');
        }
      }
      syncDrawerAudioPreviewDOM();
      return;
    }
    const myToken = ++drawerAudio.token;
    try { audioEl.pause(); } catch (_) {}
    drawerAudio.itemId = item.id;
    drawerAudio.scope = scope;
    drawerAudio.srcRaw = rawSrc;
    drawerAudio.playing = false;
    drawerAudio.loading = true;
    drawerAudio.duration = getDrawerItemSavedDuration(item);
    drawerAudio.pendingSeekRatio = startRatio;
    drawerAudio.currentTime = (startRatio !== null && drawerAudio.duration > 0)
      ? startRatio * drawerAudio.duration
      : 0;
    syncDrawerAudioPreviewDOM();

    const playable = await resolvePlayableDrawerMediaUrl(rawSrc);
    if (myToken !== drawerAudio.token) return;
    if (!playable) {
      drawerAudio.loading = false;
      drawerAudio.itemId = null;
      drawerAudio.pendingSeekRatio = null;
      syncDrawerAudioPreviewDOM();
      toast('Audio file is still loading or unavailable');
      return;
    }
    const safeSrc = typeof sanitizeAudioSrc === 'function' ? (sanitizeAudioSrc(playable) || playable) : playable;
    audioEl.src = safeSrc;
    if (startRatio === null) {
      try { audioEl.currentTime = 0; } catch (_) {}
    }
    try {
      await audioEl.play();
      if (myToken !== drawerAudio.token) return;
      if (drawerAudio.pendingSeekRatio !== null && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        const targetT = drawerAudio.pendingSeekRatio * audioEl.duration;
        drawerAudio.pendingSeekRatio = null;
        drawerAudio.duration = audioEl.duration;
        try { audioEl.currentTime = targetT; } catch (_) {}
        drawerAudio.currentTime = targetT;
        syncDrawerAudioPreviewDOM();
      }
    } catch (_) {
      drawerAudio.playing = false;
      drawerAudio.loading = false;
      syncDrawerAudioPreviewDOM();
      toast('Click play again to start audio');
    }
  }

  async function toggleDrawerVideoPreview(item, scope = curScope()) {
    if (!item) return;
    if (drawerVideoPreview && drawerVideoPreview.itemId === item.id && drawerVideoPreview.scope === scope) {
      stopDrawerVideoPreview();
      return;
    }
    const info = getDrawerItemVideoInfo(item);
    if (!info) {
      toast('No video source attached yet');
      return;
    }
    stopDrawerAudioPreview({ silent: false, rerender: false });
    let resolvedUrl = info.url;
    if (info.isDirectVideo && typeof isIdbMediaRef === 'function' && isIdbMediaRef(info.raw)) {
      resolvedUrl = await resolvePlayableDrawerMediaUrl(info.raw);
      if (!resolvedUrl) {
        toast('Video file is unavailable');
        return;
      }
    }
    drawerVideoPreview = {
      itemId: item.id,
      scope,
      url: resolvedUrl,
      isDirectVideo: info.isDirectVideo
    };
    renderStashDrawer();
  }

  function groupForDrawerDisplay(items, scope = curScope()) {
    if (typeof groupShelfItemsIntoStacks === 'function') {
      return groupShelfItemsIntoStacks(items, scope);
    }
    return (Array.isArray(items) ? items : []).filter(Boolean).map(it => ({ key: it.id, item: it, items: [it], count: 1 }));
  }

  function itemNameOrRenameHTML(item, clsName, allowDblRename = false) {
    const isAudio = item?.kind === 'media' && item?.meta?.mediaType === 'audio';
    if (renamingItemId === item.id) {
      return `<input type="text" class="stash-inline-rename-input" data-item-rename-input="${esc(item.id)}" value="${esc(item.title)}" maxlength="100" autocomplete="off" aria-label="Rename item" />`;
    }
    const dblAttr = (allowDblRename && isAudio) ? ` data-item-dblrename="${esc(item.id)}" title="${esc(item.title)} (double-click to rename)"` : ` title="${esc(item.title)}"`;
    return `<div class="${clsName}"${dblAttr}>${esc(item.title)}</div>`;
  }

  function buildDrawerPlayBtnHTML(item, scope = curScope()) {
    if (!item || item.kind !== 'media') return '';
    const mt = item.meta?.mediaType;
    if (mt === 'audio' && getDrawerItemAudioSrc(item)) {
      const isPlaying = drawerAudio.itemId === item.id && drawerAudio.scope === scope && drawerAudio.playing;
      return `<button type="button" class="stash-media-play-btn${isPlaying ? ' is-playing' : ''}" data-stash-act="toggle-play" data-media-kind="audio" data-stash-id="${esc(item.id)}" title="${isPlaying ? 'Pause' : 'Play preview'}" aria-label="${isPlaying ? 'Pause' : 'Play preview'}">${isPlaying ? pauseMiniSVG : playMiniSVG}</button>`;
    }
    if (mt === 'video' && getDrawerItemVideoInfo(item)) {
      const isActive = Boolean(drawerVideoPreview && drawerVideoPreview.itemId === item.id && drawerVideoPreview.scope === scope);
      return `<button type="button" class="stash-media-play-btn${isActive ? ' is-playing' : ''}" data-stash-act="toggle-play" data-media-kind="video" data-stash-id="${esc(item.id)}" title="${isActive ? 'Stop video' : 'Play video'}" aria-label="${isActive ? 'Stop video' : 'Play video'}">${isActive ? stopMiniSVG : playMiniSVG}</button>`;
    }
    return '';
  }

  function buildDrawerInlineAudioBarHTML(item, scope = curScope()) {
    if (!item || item.kind !== 'media' || item.meta?.mediaType !== 'audio') return '';
    const isThis = drawerAudio.itemId === item.id && drawerAudio.scope === scope;
    const dur = isThis && drawerAudio.duration > 0 ? drawerAudio.duration : 0;
    const pct = dur > 0 ? Math.max(0, Math.min(100, (drawerAudio.currentTime / dur) * 100)) : 0;
    const timeStr = isThis
      ? (dur > 0 ? `${formatDrawerTime(drawerAudio.currentTime)} / ${formatDrawerTime(dur)}` : (drawerAudio.loading ? 'Loading…' : formatDrawerTime(drawerAudio.currentTime)))
      : '';
    return `
      <div class="stash-inline-audio-bar" data-stash-audio-bar="${esc(item.id)}"${isThis ? '' : ' hidden'}>
        <div class="stash-inline-audio-track" data-stash-audio-scrub="${esc(item.id)}" role="slider" aria-label="Seek audio" tabindex="0">
          <div class="stash-inline-audio-fill" style="width:${pct.toFixed(1)}%;"></div>
        </div>
        <span class="stash-inline-audio-time">${esc(timeStr)}</span>
      </div>
    `;
  }

  function buildDrawerInlineVideoStageHTML(item, scope = curScope()) {
    if (!drawerVideoPreview || drawerVideoPreview.itemId !== item.id || drawerVideoPreview.scope !== scope) return '';
    const v = drawerVideoPreview;
    const safeUrl = esc(v.url);
    const mediaEl = v.isDirectVideo
      ? `<video class="stash-inline-video-el" src="${safeUrl}" controls autoplay playsinline></video>`
      : `<iframe class="stash-inline-video-el" src="${safeUrl}${v.url.includes('?') ? '&' : '?'}autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return `
      <div class="stash-inline-video-stage">
        ${mediaEl}
        <button type="button" class="stash-inline-video-close" data-stash-act="stop-video" data-stash-id="${esc(item.id)}" aria-label="Close video preview" title="Close preview">${delSVG}</button>
      </div>
    `;
  }

  function buildDrawerStackBadgeHTML(stackCount) {
    return stackCount > 1
      ? `<span class="stash-stack-badge" title="${stackCount} identical copies stacked">×${stackCount}</span>`
      : '';
  }

  function curScope() {
    return activeDrawerScope === 'library' ? 'library' : 'shelf';
  }
  function curItems(scope = curScope()) {
    return scope === 'library'
      ? (Array.isArray(mediaLibraryItems) ? mediaLibraryItems : [])
      : (Array.isArray(stashItems) ? stashItems : []);
  }
  function curFolders(scope = curScope()) {
    return scope === 'library'
      ? (Array.isArray(mediaLibraryFolders) ? mediaLibraryFolders : [])
      : (Array.isArray(stashFolders) ? stashFolders : []);
  }

  function saveCurrentNavState() {
    const slot = navByScope[curScope()];
    if (!slot) return;
    slot.activeFolderId = activeFolderId;
    slot.openCabinetId = openCabinetId;
    slot.cabinetSubFolderId = cabinetSubFolderId;
    slot.viewAll = resolveStashViewAll();
  }

  function setActiveDrawerScope(nextScope, opts = {}) {
    const norm = nextScope === 'library' ? 'library' : 'shelf';
    if (norm === activeDrawerScope && !opts.force) return activeDrawerScope;
    saveCurrentNavState();
    activeDrawerScope = norm;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(DRAWER_SCOPE_PREF_KEY, norm);
    } catch (_) {}
    const slot = navByScope[norm] || { activeFolderId: null, openCabinetId: null, cabinetSubFolderId: null, viewAll: false };
    activeFolderId = opts.folderId !== undefined ? opts.folderId : slot.activeFolderId;
    openCabinetId = opts.openCabinetId !== undefined ? opts.openCabinetId : slot.openCabinetId;
    cabinetSubFolderId = opts.cabinetSubFolderId !== undefined ? opts.cabinetSubFolderId : slot.cabinetSubFolderId;
    if (opts.viewAll !== undefined) {
      slot.viewAll = Boolean(opts.viewAll);
      if (settings) settings.stashViewAll = Boolean(opts.viewAll);
    } else if (settings) {
      settings.stashViewAll = Boolean(slot.viewAll);
    }
    renamingFolderId = null;
    renamingItemId = null;
    stopDrawerMediaPreview({ silent: true });
    activeSiftIdx = 0;
    hoveredSiftIdx = -1;
    minNavDir = 'none';
    if (searchInput) {
      searchInput.placeholder = norm === 'library' ? 'Search library…' : 'Search…';
    }
    if (!opts.silent) renderStashDrawer();
    return activeDrawerScope;
  }

  function clearDrawerTabDragDwell() {
    if (tabDwellTimer) {
      clearTimeout(tabDwellTimer);
      tabDwellTimer = 0;
    }
    tabDwellScope = null;
    scopeShelfBtn?.classList.remove('is-drag-dwell');
    scopeLibraryBtn?.classList.remove('is-drag-dwell');
  }

  function updateDrawerTabDragDwell(clientX, clientY, opts = {}) {
    if (!drawer.classList.contains('open')) {
      clearDrawerTabDragDwell();
      return;
    }
    let hitScope = null;
    if (scopeShelfBtn) {
      const r = scopeShelfBtn.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) hitScope = 'shelf';
    }
    if (!hitScope && scopeLibraryBtn) {
      const r = scopeLibraryBtn.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) hitScope = 'library';
    }
    if (!hitScope || hitScope === activeDrawerScope) {
      clearDrawerTabDragDwell();
      return;
    }
    if (tabDwellScope === hitScope && tabDwellTimer) return;
    clearDrawerTabDragDwell();
    tabDwellScope = hitScope;
    const btn = hitScope === 'library' ? scopeLibraryBtn : scopeShelfBtn;
    btn?.classList.add('is-drag-dwell');
    tabDwellTimer = setTimeout(() => {
      const target = tabDwellScope;
      clearDrawerTabDragDwell();
      if (!target || target === activeDrawerScope) return;
      setActiveDrawerScope(target);
      if (opts.itemKind && typeof setStashDropArmed === 'function') {
        setStashDropArmed(true, { autoOpen: false, itemKind: opts.itemKind, mediaType: opts.mediaType });
      }
    }, 350);
  }
  window.getActiveDrawerScope = curScope;
  window.setActiveDrawerScope = setActiveDrawerScope;
  window.updateDrawerTabDragDwell = updateDrawerTabDragDwell;
  window.clearDrawerTabDragDwell = clearDrawerTabDragDwell;

  const esc = s => escapeHTML(String(s || ''));

  const delSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8"/></svg>';
  const renameSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11.2 2.4 13.6 4.8 5.6 12.8H3.2v-2.4l8-8Z"/></svg>';
  const playMiniSVG = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 3.1a.6.6 0 0 1 .9-.52l8.1 4.9a.6.6 0 0 1 0 1.04l-8.1 4.9a.6.6 0 0 1-.9-.52V3.1Z"/></svg>';
  const pauseMiniSVG = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.8" width="3.2" height="10.4" rx="1"/><rect x="9.3" y="2.8" width="3.2" height="10.4" rx="1"/></svg>';
  const stopMiniSVG = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.6"/></svg>';
  const folderSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h2.9l1.3 1.6h5.4A1.2 1.2 0 0 1 14 5.8v6a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 11.8V4.2Z"/></svg>';
  const folderBackSVG = '<svg class="stash-min-folder-back-svg" viewBox="0 0 44 34" fill="currentColor" aria-hidden="true"><path d="M5 3h10.2c1.25 0 2.4.62 3.08 1.66L19.8 7H39c2.21 0 4 1.79 4 4v18c0 2.21-1.79 4-4 4H5c-2.21 0-4-1.79-4-4V7c0-2.21 1.79-4 4-4Z"/></svg>';
  const chevronSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.2 4.2 3.8 3.8-3.8 3.8"/></svg>';
  const emptySVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5h17v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z"/><path d="M3.5 7.5 5.8 4.2A1.4 1.4 0 0 1 7 3.6h10a1.4 1.4 0 0 1 1.2.6l2.3 3.3"/><path d="M9.5 12h5"/></svg>';

  function resolveDrawerImgAttrs(rawUrl, fallbackThumb = '') {
    const raw = String(rawUrl || '');
    const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
    const resolved = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(raw, fallbackThumb) : (raw || fallbackThumb);
    const idbAttr = isIdb ? ` data-idb-src="${esc(raw)}"` : '';
    if (isIdb && !resolved) return idbAttr.trim();
    return `src="${esc(resolved)}"${idbAttr}`;
  }

  function isHexDark(hex) {
    if (typeof hex !== 'string') return false;
    const h = hex.trim().replace(/^#/, '');
    if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return false;
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 142;
  }

  function itemAccentColor(item) {
    if (!item) return '#ecece7';
    if (item.kind === 'media') {
      const m = item.meta || {};
      if (m.mediaType === 'audio') return m.vinylColor || '#6c5ce7';
      if (m.mediaType === 'pdf') return '#d9483b';
      if (m.mediaType === 'video') return '#2f5fd0';
      if (m.mediaType === 'embed') return '#1c8c7c';
      return '#dadad3';
    }
    return item.color || '#f4f4f0';
  }

  function resolveDrawerStyle() {
    const raw = settings?.drawerStyle;
    if (['minimal', 'tactile', 'birdseye', 'cabinet'].includes(raw)) return raw;
    return 'minimal';
  }

  function resolveStashViewMode() {
    return settings?.stashViewMode === 'grid' ? 'grid' : 'list';
  }

  function resolveStashGridSize() {
    const sz = settings?.stashGridSize;
    return ['sm', 'md', 'lg'].includes(sz) ? sz : 'md';
  }

  function resolveStashViewAll() {
    return Boolean(settings?.stashViewAll);
  }

  function isProtectedFolder(folder) {
    if (typeof isSystemCategoryFolder === 'function') return isSystemCategoryFolder(folder, curScope());
    return typeof isRootCategoryFolder === 'function' && isRootCategoryFolder(folder, curScope());
  }

  function getItemFolderId(item, scope = curScope()) {
    if (!item) return scope === 'library' ? 'lib_media_photos' : 'fld_cards';
    if (item.folderId && typeof getStashFolder === 'function' && getStashFolder(item.folderId, scope)) return item.folderId;
    return typeof inferDefaultFolderIdForKind === 'function'
      ? inferDefaultFolderIdForKind(item.kind, item.meta?.mediaType || item.meta?.subType || null, scope)
      : (scope === 'library' ? 'lib_media_photos' : 'fld_cards');
  }

  function itemsInFolder(folderId, { recursive = false, scope = curScope() } = {}) {
    const all = curItems(scope);
    if (!folderId) return all.slice();
    const ids = (recursive && typeof getStashFolderDescendantIds === 'function')
      ? getStashFolderDescendantIds(folderId, scope)
      : new Set([folderId]);
    return all.filter(it => it && ids.has(getItemFolderId(it, scope)));
  }

  function searchItemsGlobal(query, scope = curScope()) {
    const q = query.trim().toLowerCase();
    return curItems(scope).filter(item => {
      if (!item) return false;
      const fid = getItemFolderId(item, scope);
      const fname = typeof getStashFolder === 'function' ? (getStashFolder(fid, scope)?.name || '') : '';
      const hay = `${item.title || ''} ${formatStashMeta(item)} ${item.meta?.snippet || ''} ${item.meta?.artist || ''} ${fname}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function activeSiftItems() {
    const scope = curScope();
    let raw = [];
    if (searchQuery.trim()) raw = searchItemsGlobal(searchQuery, scope);
    else if (resolveStashViewAll()) raw = curItems(scope).slice();
    else if (activeFolderId) raw = itemsInFolder(activeFolderId, { recursive: false, scope });
    return groupForDrawerDisplay(raw, scope).map(g => g.item);
  }

  function itemMatchesPickerType(item, mediaType) {
    if (!item || item.kind !== 'media') return false;
    const mt = item.meta?.mediaType || 'image';
    if (!mediaType || mediaType === 'any') return true;
    if (mediaType === 'image') return mt === 'image';
    if (mediaType === 'gallery') return mt === 'image' || mt === 'gallery';
    return mt === mediaType;
  }

  function countPickerMatchingShelfItems() {
    if (!pickerSession) return 0;
    return curItems('shelf').filter(it => itemMatchesPickerType(it, pickerSession.mediaType)).length;
  }

  function folderPeekSwatches(folderId, max = 4) {
    const insideAll = itemsInFolder(folderId, { recursive: true });
    if (!insideAll.length) return [];
    const swatches = [];
    for (const it of insideAll) {
      if (swatches.length >= max) break;
      const m = it.meta || {};
      let img = null;
      let thumb = it.thumbSrc || m.thumbSrc || '';
      if (it.kind === 'media' && m.mediaType === 'image' && (m.src || thumb)) {
        img = m.src || thumb;
      } else if (it.kind === 'media' && m.mediaType === 'gallery' && Array.isArray(m.thumbs) && m.thumbs.length) {
        img = m.thumbs[0];
      } else if (it.kind === 'media' && m.mediaType === 'audio' && m.coverSrc) {
        img = m.coverSrc;
      }
      swatches.push({
        color: itemAccentColor(it),
        round: it.kind === 'media' && m.mediaType === 'audio',
        img,
        thumb
      });
    }
    if (swatches.length < max) {
      for (const it of insideAll) {
        if (swatches.length >= max) break;
        const m = it.meta || {};
        if (it.kind === 'media' && m.mediaType === 'gallery' && Array.isArray(m.thumbs) && m.thumbs.length > 1) {
          for (let ti = 1; ti < m.thumbs.length && swatches.length < max; ti++) {
            swatches.push({
              color: itemAccentColor(it),
              round: false,
              img: m.thumbs[ti],
              thumb: ''
            });
          }
        }
      }
    }
    return swatches;
  }

  function formatStashMeta(item) {
    const m = item.meta || {};
    if (item.kind === 'media') {
      const mt = m.mediaType || 'image';
      if (mt === 'audio') {
        const parts = [m.navigator === 'vinyl' ? 'Vinyl' : (m.navigator === 'vinyl-sleeve' ? 'Vinyl Sleeve' : 'Audio')];
        if (m.artist) parts.push(m.artist);
        if (m.trackCount > 1) parts.push(`${m.trackCount} tracks`);
        return parts.join(' · ');
      }
      if (mt === 'gallery') {
        const layoutLabel = m.galleryLayout === 'stack'
          ? 'Card stack'
          : (m.galleryLayout === 'accordion' ? 'Accordion gallery' : 'Gallery');
        return `${layoutLabel} · ${m.itemCount || 0} photos`;
      }
      if (mt === 'image') return m.isPng ? 'Image · PNG cutout' : 'Image';
      if (mt === 'video') return 'Video';
      if (mt === 'pdf') return 'PDF document';
      if (mt === 'embed') return 'Web embed';
      return 'Media';
    }
    if (item.kind === 'table') {
      const parts = [`Table · ${m.rows || 0}×${m.cols || 0}`];
      if (m.mediaCount > 0) parts.push(`${m.mediaCount} media`);
      return parts.join(' · ');
    }
    if (item.kind === 'container') {
      const label = m.subType === 'section' ? 'Section' : 'Container';
      return `${label} · ${m.childCount || 0} inside`;
    }
    if (item.kind === 'text') {
      if (m.subType === 'header') return 'Header';
      if (m.subType === 'ticklist') return 'Ticklist';
      if (m.subType === 'bullets') return 'Bullet list';
      if (m.subType === 'numbered') return 'Numbered list';
      return 'Paragraph';
    }
    if (m.childCount > 0) return `Card · ${m.childCount} nested`;
    if (m.blockCount > 0) return `Card · ${m.blockCount} blocks`;
    return 'Card';
  }

  function renderMiniPreview(item, size = 'sm') {
    const m = item.meta || {};
    const fill = item.color || '#ffffff';
    const darkFill = isHexDark(fill);
    const fillCls = darkFill ? ' is-dark-fill' : '';
    if (item.kind === 'media') {
      if (m.mediaType === 'audio') {
        const vCls = size === 'lg' ? ' is-lg' : (size === 'md' ? ' is-md' : '');
        return `<span class="stash-mini-vinyl${vCls}" style="--v-col:${esc(m.vinylColor || '#6c5ce7')};"></span>`;
      }
      if (m.mediaType === 'image' && (m.src || item.thumbSrc || m.thumbSrc)) {
        return `<img ${resolveDrawerImgAttrs(m.src || item.thumbSrc || m.thumbSrc, item.thumbSrc || m.thumbSrc || '')} alt="" draggable="false" />`;
      }
      if (m.mediaType === 'gallery' && Array.isArray(m.thumbs) && m.thumbs.length) {
        const tiles = m.thumbs.slice(0, 4).map(u => `<img ${resolveDrawerImgAttrs(u, '')} alt="" draggable="false" />`).join('');
        return `<div class="stash-mini-gal">${tiles}</div>`;
      }
      if (m.mediaType === 'pdf') return '<span class="stash-mini-doc">PDF</span>';
      if (m.mediaType === 'video') return '<span class="stash-mini-doc">VID</span>';
      if (m.mediaType === 'embed') return '<span class="stash-mini-doc">WEB</span>';
      return '<span class="stash-mini-doc">MEDIA</span>';
    }
    if (item.kind === 'table') {
      return `<div class="stash-mini-tbl${fillCls}" style="--c-fill:${esc(fill)};">${'<span></span>'.repeat(9)}</div>`;
    }
    if ((size === 'lg' || size === 'md') && m.snippet) {
      return `<div class="stash-sift-snippet${fillCls}" style="--c-fill:${esc(fill)};">${esc(m.snippet)}</div>`;
    }
    return `<div class="stash-mini-card${fillCls}" style="--c-fill:${esc(fill)};"><i></i><i></i><i></i></div>`;
  }

  function folderActionButtonsHTML(folder) {
    const scope = curScope();
    const isSys = isProtectedFolder(folder);
    const canAddSub = typeof canCreateSubfolderIn === 'function' ? canCreateSubfolderIn(folder, scope) : true;
    const canDel = !isSys && curFolders(scope).length > 1;
    if (!canAddSub && isSys) return '';
    return `
      <span class="stash-folder-actions">
        ${canAddSub ? `<button type="button" class="stash-act-btn" data-folder-act="new-sub" data-folder-id="${esc(folder.id)}" title="New subfolder" aria-label="New subfolder">+</button>` : ''}
        ${!isSys ? `<button type="button" class="stash-act-btn" data-folder-act="rename" data-folder-id="${esc(folder.id)}" title="Rename folder" aria-label="Rename folder">${renameSVG}</button>` : ''}
        ${canDel ? `<button type="button" class="stash-act-btn" data-folder-act="delete" data-folder-id="${esc(folder.id)}" title="Delete folder" aria-label="Delete folder">${delSVG}</button>` : ''}
      </span>
    `;
  }

  function folderNameOrRenameHTML(folder, clsName) {
    const isSys = isProtectedFolder(folder);
    if (!isSys && renamingFolderId === folder.id) {
      return `<input type="text" class="stash-inline-rename-input" data-rename-input="${esc(folder.id)}" value="${esc(folder.name)}" maxlength="48" autocomplete="off" aria-label="Rename folder" />`;
    }
    if (isSys) {
      return `<span class="${clsName}">${esc(folder.name)}</span>`;
    }
    return `<span class="${clsName}" data-folder-dblrename="${esc(folder.id)}" title="Double-click to rename">${esc(folder.name)}</span>`;
  }

  function createAndRenameFolderInstant(parentId) {
    const scope = curScope();
    if (parentId !== null && (typeof getStashFolder !== 'function' || !getStashFolder(parentId, scope))) return null;
    if (parentId === null && scope !== 'library') return null;
    if (typeof canCreateSubfolderIn === 'function' && !canCreateSubfolderIn(parentId, scope)) return null;
    const style = resolveDrawerStyle();
    if (style === 'cabinet') {
      if (parentId) {
        const rootCat = getStashFolderPath(parentId, scope)[0];
        if (rootCat) openCabinetId = rootCat.id;
        if (parentId !== openCabinetId) cabinetSubFolderId = parentId;
      }
    } else if (activeFolderId !== parentId) {
      minNavDir = 'in';
      activeFolderId = parentId;
      activeSiftIdx = 0;
      hoveredSiftIdx = -1;
    }
    const created = createStashFolder('', parentId, { scope });
    if (!created) return null;
    renamingFolderId = created.id;
    renderStashDrawer();
    return created;
  }

  function renderBreadcrumbs(style) {
    if (!crumbsEl) return;
    const scope = curScope();
    const isSearching = Boolean(searchQuery.trim());
    const isViewAll = !isSearching && resolveStashViewAll();
    const curTargetFolderId = style === 'cabinet'
      ? (cabinetSubFolderId || openCabinetId)
      : activeFolderId;
    const canAddSub = !isViewAll && Boolean(
      (curTargetFolderId === null && scope === 'library') ||
      (curTargetFolderId && (
        typeof canCreateSubfolderIn === 'function'
          ? canCreateSubfolderIn(curTargetFolderId, scope)
          : getStashFolder(curTargetFolderId, scope)
      ))
    );
    if (newFolderBtn) newFolderBtn.hidden = isSearching || !canAddSub;

    if (isSearching) {
      if (rootTabsEl) rootTabsEl.hidden = true;
      crumbsEl.hidden = false;
      crumbsEl.innerHTML = `<span class="stash-crumb is-current">Search results</span>`;
      return;
    }

    const showRootTabs = isViewAll || !curTargetFolderId;
    if (rootTabsEl) rootTabsEl.hidden = !showRootTabs;
    if (foldersTabBtn) {
      foldersTabBtn.classList.toggle('active', !isViewAll);
      foldersTabBtn.setAttribute('aria-selected', !isViewAll ? 'true' : 'false');
    }
    if (viewAllBtn) {
      viewAllBtn.classList.toggle('active', isViewAll);
      viewAllBtn.setAttribute('aria-selected', isViewAll ? 'true' : 'false');
      viewAllBtn.setAttribute('aria-pressed', isViewAll ? 'true' : 'false');
    }
    if (showRootTabs) {
      crumbsEl.hidden = true;
      crumbsEl.innerHTML = '';
      return;
    }

    crumbsEl.hidden = false;
    if (style === 'cabinet') {
      const openF = openCabinetId ? getStashFolder(openCabinetId, scope) : null;
      const subPath = (openF && cabinetSubFolderId) ? getStashFolderPath(cabinetSubFolderId, scope) : [];
      const crumbs = subPath.length ? subPath : (openF ? [openF] : []);
      const parts = [`<button type="button" class="stash-crumb" data-nav-cabinet-root="1">Drawers</button>`];
      crumbs.forEach((f, idx) => {
        parts.push('<span class="stash-crumb-sep">/</span>');
        const isLast = idx === crumbs.length - 1;
        parts.push(`<button type="button" class="stash-crumb${isLast ? ' is-current' : ''}" data-nav-cabinet="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}">${esc(f.name)}</button>`);
      });
      crumbsEl.innerHTML = parts.join('');
      return;
    }
    const path = activeFolderId ? getStashFolderPath(activeFolderId, scope) : [];
    const parts = [];
    if (path.length >= 3) {
      const hiddenAncestors = path.slice(0, path.length - 2);
      const jumpBack = hiddenAncestors[hiddenAncestors.length - 1];
      const fullHint = ['Folders', ...hiddenAncestors.map(f => f.name)].join(' / ');
      parts.push(`<button type="button" class="stash-crumb" data-nav-folder="${esc(jumpBack.id)}" data-folder-drop-id="${esc(jumpBack.id)}" title="Back to ${esc(fullHint)}">…</button>`);
      const visible = path.slice(path.length - 2);
      visible.forEach((f, idx) => {
        parts.push('<span class="stash-crumb-sep">/</span>');
        const isLast = idx === visible.length - 1;
        parts.push(`<button type="button" class="stash-crumb${isLast ? ' is-current' : ''}" data-nav-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}">${esc(f.name)}</button>`);
      });
    } else {
      parts.push(`<button type="button" class="stash-crumb" data-nav-folder="" data-folder-drop-id="__root__">Folders</button>`);
      path.forEach((f, idx) => {
        parts.push('<span class="stash-crumb-sep">/</span>');
        const isLast = idx === path.length - 1;
        parts.push(`<button type="button" class="stash-crumb${isLast ? ' is-current' : ''}" data-nav-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}">${esc(f.name)}</button>`);
      });
    }
    crumbsEl.innerHTML = parts.join('');
    crumbsEl.scrollLeft = crumbsEl.scrollWidth;
  }

  function renderSubtabStrip(parentFolderId) {
    const scope = curScope();
    const subs = getStashFolderChildren(parentFolderId, scope);
    const canAddSub = typeof canCreateSubfolderIn === 'function' ? canCreateSubfolderIn(parentFolderId, scope) : true;
    const tabs = subs.map(f => {
      const cnt = countStashItemsInFolder(f.id, { recursive: true, scope });
      return `
        <button type="button" class="stash-subtab" data-open-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}" title="Open ${esc(f.name)} or drop items here">
          <span>${esc(f.name)}</span>
          <span class="stash-subtab-cnt">${cnt}</span>
        </button>
      `;
    }).join('');
    if (!tabs && !canAddSub) return '';
    return `
      <div class="stash-subtab-strip" role="tablist" aria-label="Subfolders">
        ${tabs}
        ${canAddSub ? `<button type="button" class="stash-subtab is-add" data-folder-act="new-sub" data-folder-id="${esc(parentFolderId)}" title="Add subfolder">+ Sub</button>` : ''}
      </div>
    `;
  }

  function renderMinimalRow(item, idx, showFolderPath, stackCount = 1) {
    const scope = curScope();
    const fPath = showFolderPath ? getStashFolderPath(getItemFolderId(item, scope), scope).map(f => f.name).join(' / ') : '';
    const staggerIdx = Math.min(idx, 7);
    const subCount = (item.kind !== 'container' && Array.isArray(item.nodes) && item.nodes.length > 1)
      ? (item.nodes.length - 1)
      : 0;
    const isAudio = item.kind === 'media' && item.meta?.mediaType === 'audio';
    const isVideo = item.kind === 'media' && item.meta?.mediaType === 'video';
    const isAudioThis = isAudio && drawerAudio.itemId === item.id && drawerAudio.scope === scope;
    const isAudioPlaying = isAudioThis && drawerAudio.playing;
    const isVideoActive = isVideo && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === item.id && drawerVideoPreview.scope === scope);
    const pickerDimCls = (pickerSession && !itemMatchesPickerType(item, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
    const stackCls = stackCount > 1 ? ' is-stacked' : '';
    const stackDepthAttr = stackCount > 1 ? ` data-stack-depth="${Math.min(3, stackCount)}" data-stack-count="${stackCount}"` : '';
    const stateCls = `${isAudioThis ? ' is-audio-active' : ''}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}${renamingItemId === item.id ? ' is-renaming' : ''}`;
    const removeLabel = stackCount > 1
      ? `Remove 1 from stack (${stackCount} total)`
      : (scope === 'library' ? 'Delete from Library' : 'Remove from shelf');
    const videoPlayBtnHTML = isVideo ? buildDrawerPlayBtnHTML(item, scope) : '';
    const renameBtnHTML = isAudio
      ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(item.id)}" aria-label="Rename track" title="Rename track">${renameSVG}</button>`
      : '';
    const audioBarHTML = isAudio ? buildDrawerInlineAudioBarHTML(item, scope) : '';
    const videoStageHTML = isVideoActive ? buildDrawerInlineVideoStageHTML(item, scope) : '';
    const audioRenameRowHTML = (isAudio && renamingItemId === item.id)
      ? `<div class="stash-min-audio-label">${itemNameOrRenameHTML(item, 'stash-min-audio-title', true)}</div>`
      : '';
    return `
      <div class="stash-min-row is-canvas-replica${pickerDimCls}${stackCls}${stateCls}" data-stash-id="${esc(item.id)}" data-row-idx="${idx}"${stackDepthAttr} style="--row-i:${staggerIdx};">
        ${videoStageHTML || `
          <div class="stash-min-card-stage" data-replica-stage="${esc(item.id)}">
            <div class="stash-min-card-scaler" data-replica-scaler="${esc(item.id)}"></div>
            ${subCount > 0 ? `<span class="stash-min-replica-badge">+${subCount}</span>` : ''}
            ${(!isVideoActive && videoPlayBtnHTML) ? `<div class="stash-min-play-slot">${videoPlayBtnHTML}</div>` : ''}
          </div>
        `}
        ${audioRenameRowHTML}
        ${audioBarHTML}
        ${fPath ? `<div class="stash-min-replica-path">${esc(fPath)}</div>` : ''}
        ${buildDrawerStackBadgeHTML(stackCount)}
        <div class="stash-row-actions">
          ${renameBtnHTML}
          <button type="button" class="stash-act-btn is-danger" data-stash-act="remove" data-stash-id="${esc(item.id)}" aria-label="${esc(removeLabel)}" title="${esc(removeLabel)}">${delSVG}</button>
        </div>
      </div>
    `;
  }

  function hydrateMinimalCanvasCards(items) {
    if (!Array.isArray(items) || !items.length) return;
    const byId = new Map(items.map(it => [it.id, it]));
    const viewMode = resolveStashViewMode();
    const gridSize = resolveStashGridSize();
    const isGrid = viewMode === 'grid';
    const fallbackW = isGrid ? (gridSize === 'sm' ? 84 : (gridSize === 'lg' ? 274 : 132)) : 274;
    const maxScale = (isGrid && gridSize === 'lg') ? 0.98 : 0.94;
    const maxH = isGrid ? (gridSize === 'sm' ? 132 : (gridSize === 'lg' ? 290 : 196)) : 280;
    body.querySelectorAll('[data-replica-stage]').forEach(stageEl => {
      const sid = stageEl.dataset.replicaStage;
      const item = byId.get(sid);
      const scalerEl = stageEl.querySelector('[data-replica-scaler]');
      if (!item || !scalerEl) return;
      const safePrefix = `sr_${String(sid).replace(/[^a-zA-Z0-9_-]/g, '')}_`;
      const built = buildStashGhostCardNode(item, { forShelfReplica: true, idPrefix: safePrefix });
      if (!built || !built.el) return;
      scalerEl.innerHTML = '';
      scalerEl.style.width = `${built.width}px`;
      scalerEl.appendChild(built.el);

      // Keep SVG-shaped cards matched pixel-for-pixel to their rendered DOM height (same as canvas syncMeasuredDOMLayout)
      if (!built.isComposite && built.previewNode && built.el.classList.contains('is-svg-shape') && typeof cardShapeSVG === 'function') {
        const renderedH = Math.ceil(built.el.offsetHeight || built.height || 0);
        const renderedW = Math.ceil(built.width || built.el.offsetWidth || 0);
        if (renderedH > 0 && Math.abs(renderedH - (built.height || 0)) > 2) {
          const st = typeof effectiveStyle === 'function' ? effectiveStyle(built.previewNode) : (built.previewNode.style || {});
          built.el.style.minHeight = `${renderedH}px`;
          if (typeof computeHeaderShapeVars === 'function') {
            const shapeVars = computeHeaderShapeVars(st.shape, renderedW, renderedH, true, false);
            for (const [k, val] of Object.entries(shapeVars)) built.el.style.setProperty(k, val);
          }
          const oldSvg = built.el.querySelector('.node-shape-svg');
          if (oldSvg) {
            oldSvg.outerHTML = cardShapeSVG(st.shape, renderedW, renderedH, st, false, built.previewNode.attachments);
            prefixReplicaSvgIds(built.el, safePrefix);
          }
        }
      }

      const availW = Math.max(54, stageEl.clientWidth || fallbackW);
      const isTextReplica = Boolean(built.isTextReplica || item.kind === 'text');
      const naturalW = Math.max(40, built.width || built.el.offsetWidth || 220);
      const naturalH = Math.max(isTextReplica ? 42 : 36, built.isComposite ? (built.height || built.el.offsetHeight || 120) : (built.el.offsetHeight || built.height || 72));
      const rawScale = Math.min(maxScale, availW / naturalW, maxH / naturalH);
      const scale = isTextReplica ? Math.max(Math.min(maxScale, availW / naturalW), Math.min(0.68, rawScale)) : rawScale;
      const scaledW = naturalW * scale;
      const scaledH = naturalH * scale;
      const stageH = Math.max(isTextReplica ? 38 : 24, Math.min(maxH, Math.ceil(scaledH)));
      const offsetX = Math.max(0, (availW - scaledW) / 2);

      stageEl.classList.toggle('is-text-replica-stage', isTextReplica);
      stageEl.style.height = `${stageH}px`;
      stageEl.style.setProperty('--card-inset-x', `${offsetX.toFixed(1)}px`);
      stageEl.classList.remove('is-tall-clamped');
      scalerEl.style.transform = `translate3d(${offsetX.toFixed(1)}px, 0, 0) scale(${scale.toFixed(4)})`;
      stageEl.dataset.replicaScale = scale.toFixed(4);
      stageEl.dataset.replicaW = scaledW.toFixed(1);
      stageEl.dataset.replicaH = stageH.toFixed(1);
    });
    syncDrawerAudioPreviewDOM();
  }

  function syncMinimalIncomingDropSlot(show, ghostHeight = 96) {
    const existing = body.querySelector('.stash-min-incoming-slot');
    if (!show || resolveDrawerStyle() !== 'minimal' || (!activeFolderId && !resolveStashViewAll())) {
      if (existing) existing.remove();
      const emptyEl = body.querySelector('.stash-empty');
      if (emptyEl) emptyEl.style.display = '';
      return;
    }
    const targetH = Math.max(54, Math.min(144, Math.round((Number(ghostHeight) || 96) * 0.84)));
    let listEl = body.querySelector('.stash-min-list');
    if (!listEl) {
      const viewEl = body.querySelector('.stash-min-view');
      if (!viewEl) return;
      const emptyEl = viewEl.querySelector('.stash-empty');
      if (emptyEl) emptyEl.style.display = 'none';
      if (viewEl.querySelector('.stash-min-folders') && !viewEl.querySelector('.stash-min-divider')) {
        const div = document.createElement('div');
        div.className = 'stash-min-divider';
        div.setAttribute('role', 'separator');
        viewEl.appendChild(div);
      }
      listEl = document.createElement('div');
      listEl.className = 'stash-min-list';
      viewEl.appendChild(listEl);
    }
    let slot = existing;
    if (!slot) {
      slot = document.createElement('div');
      slot.className = 'stash-min-incoming-slot';
      slot.setAttribute('aria-hidden', 'true');
      slot.style.height = '0px';
      listEl.prepend(slot);
      void slot.offsetHeight;
    }
    slot.style.height = `${targetH}px`;
    slot.classList.add('is-open');
  }
  window.syncMinimalIncomingDropSlot = syncMinimalIncomingDropSlot;

  function autoOpenStashCategoryForKind(itemKind, itemSubType = null) {
    if (!itemKind) return null;
    const scope = curScope();
    if (scope === 'library' && itemKind !== 'media') return null;
    const targetId = inferDefaultFolderIdForKind(itemKind, itemSubType, scope);
    if (!targetId) return null;
    if (searchQuery.trim()) {
      searchQuery = '';
      if (searchInput) searchInput.value = '';
    }
    if (resolveStashViewAll()) return targetId;
    const style = resolveDrawerStyle();
    if (style === 'cabinet') {
      const curTarget = cabinetSubFolderId || openCabinetId;
      const compat = Boolean(curTarget && isFolderCompatibleWithKind(curTarget, itemKind, itemSubType, scope));
      if (!compat) {
        const path = getStashFolderPath(targetId, scope);
        openCabinetId = path[0]?.id || targetId;
        cabinetSubFolderId = path.length > 1 ? targetId : null;
        renderStashDrawer();
      }
      return cabinetSubFolderId || openCabinetId;
    }
    const alreadyValid = Boolean(activeFolderId && isFolderCompatibleWithKind(activeFolderId, itemKind, itemSubType, scope));
    if (!alreadyValid) {
      minNavDir = 'in';
      activeFolderId = targetId;
      activeSiftIdx = 0;
      hoveredSiftIdx = -1;
      renamingFolderId = null;
      renderStashDrawer();
    }
    return activeFolderId;
  }
  window.autoOpenStashCategoryForKind = autoOpenStashCategoryForKind;

  function clearReorderIndicators() {
    body.querySelectorAll('.is-reordering, .is-reorder-before, .is-reorder-after, .is-drag-live, .is-min-reorder-slot, .is-min-reorder-shifted').forEach(el => {
      el.classList.remove('is-reordering', 'is-reorder-before', 'is-reorder-after', 'is-drag-live', 'is-min-reorder-slot', 'is-min-reorder-shifted');
      el.style.removeProperty('--reorder-shift');
      el.style.removeProperty('--reorder-shift-x');
      el.style.removeProperty('--reorder-shift-y');
    });
    body.querySelectorAll('.is-min-reordering-list').forEach(el => el.classList.remove('is-min-reordering-list'));
    const well = body.querySelector('.stash-sift-well');
    if (well) well.classList.remove('is-sifting');
    body.classList.remove('is-sifting');
  }

  function applySiftTransforms(cards, total) {
    if (!cards.length) return;
    if (activeSiftIdx >= total) activeSiftIdx = Math.max(0, total - 1);
    if (activeSiftIdx < 0) activeSiftIdx = 0;
    const well = body.querySelector('.stash-sift-well');
    const stageH = Math.max(300, (well ? well.clientHeight : body.clientHeight) - 36);
    const maxOffset = Math.max(20, Math.min(34, Math.floor((stageH - 230) / Math.max(1, total - 1))));
    const baseTop = 24;
    const earStep = Math.min(54, Math.floor(175 / Math.max(1, total)));
    const hasRearHover = hoveredSiftIdx >= 0 && hoveredSiftIdx !== activeSiftIdx && hoveredSiftIdx < total;

    cards.forEach((card, i) => {
      const dist = i - activeSiftIdx;
      const earLeft = (i % 4) * Math.max(34, earStep);
      card.style.setProperty('--ear-left', `${earLeft}px`);

      let y = baseTop + i * maxOffset;
      let z = -Math.abs(dist) * 18;
      let rx = dist === 0 ? 0 : (dist < 0 ? -8 : -3);
      let rot = dist === 0 ? 0 : ((i % 2 === 0 ? -1 : 1) * Math.min(1.4, Math.abs(dist) * 0.45));
      let scale = dist === 0 ? 1 : Math.max(0.92, 1 - Math.abs(dist) * 0.022);

      if (dist < 0) {
        y -= Math.min(18, 12 + Math.abs(dist) * 2);
      } else if (dist > 0) {
        y += Math.min(176, 146 + (dist - 1) * Math.max(16, maxOffset - 6));
        z = -dist * 20;
      }

      if (siftDragOffsetY !== 0) {
        if (dist === 0) {
          y += siftDragOffsetY * 0.65;
          rx = Math.max(-16, Math.min(16, -siftDragOffsetY * 0.14));
          z += 12;
        } else {
          const push = dist < 0 ? Math.max(-12, siftDragOffsetY * 0.16) : Math.min(12, siftDragOffsetY * 0.16);
          y += push;
        }
      }

      const isHoveredRear = hasRearHover && i === hoveredSiftIdx;
      if (hasRearHover) {
        if (isHoveredRear) {
          y -= dist < 0 ? 14 : 10;
          z += 18;
          rx = -1;
          rot = 0;
          scale = Math.min(1.01, scale + 0.028);
        } else if (i > hoveredSiftIdx && i <= activeSiftIdx) {
          y += 18;
        } else if (i < hoveredSiftIdx && i >= activeSiftIdx) {
          y -= 10;
        }
      }

      card.classList.toggle('is-active', dist === 0);
      card.classList.toggle('is-hovered', isHoveredRear);
      card.classList.toggle('is-dimmed-peer', hasRearHover && !isHoveredRear && dist !== 0);
      card.style.zIndex = String(dist === 0 ? 60 : (isHoveredRear ? 45 : (30 - Math.abs(dist))));
      card.style.setProperty('--sift-y', `${Math.round(y)}px`);
      card.style.setProperty('--sift-z', `${Math.round(z)}px`);
      card.style.setProperty('--sift-rx', `${rx.toFixed(1)}deg`);
      card.style.setProperty('--sift-rot', `${rot.toFixed(2)}deg`);
      card.style.setProperty('--sift-scale', scale.toFixed(3));
    });

    if (statusEl) statusEl.textContent = `${activeSiftIdx + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = activeSiftIdx <= 0;
    if (nextBtn) nextBtn.disabled = activeSiftIdx >= total - 1;
  }

  function renderStashDrawer() {
    if (typeof ensureStashFolders === 'function') {
      stashFolders = ensureStashFolders(stashFolders);
    }
    if (typeof ensureMediaLibraryFolders === 'function') {
      mediaLibraryFolders = ensureMediaLibraryFolders(mediaLibraryFolders);
    }
    const scope = curScope();
    if (activeFolderId && !getStashFolder(activeFolderId, scope)) activeFolderId = null;
    if (openCabinetId && !getStashFolder(openCabinetId, scope)) { openCabinetId = null; cabinetSubFolderId = null; }
    if (cabinetSubFolderId && !getStashFolder(cabinetSubFolderId, scope)) cabinetSubFolderId = null;

    // Sync header title/count + bottom icon-only Shelf | Library dock
    drawer.dataset.drawerScope = scope;
    drawer.classList.toggle('is-picker-mode', Boolean(pickerSession));
    if (scopeSwitchEl) scopeSwitchEl.dataset.activeScope = scope;
    if (drawerTitleEl) drawerTitleEl.textContent = scope === 'library' ? 'Library' : 'Shelf';
    if (scopeShelfBtn) {
      const isShelf = scope === 'shelf';
      scopeShelfBtn.classList.toggle('active', isShelf);
      scopeShelfBtn.setAttribute('aria-selected', isShelf ? 'true' : 'false');
    }
    if (scopeLibraryBtn) {
      const isLib = scope === 'library';
      scopeLibraryBtn.classList.toggle('active', isLib);
      scopeLibraryBtn.setAttribute('aria-selected', isLib ? 'true' : 'false');
    }
    if (uploadBtn) {
      uploadBtn.title = scope === 'library'
        ? 'Upload files to Library'
        : 'Upload files to Shelf';
      uploadBtn.setAttribute('aria-label', uploadBtn.title);
    }
    if (pickerBarEl) {
      pickerBarEl.hidden = !pickerSession;
      if (pickerSession && pickerTitleEl) {
        pickerTitleEl.textContent = pickerSession.title || 'Choose Media';
      }
      if (pickerSession && pickerHintEl) {
        pickerHintEl.textContent = scope === 'library'
          ? 'Click or drag any asset to attach a copy'
          : 'Click or drag a stashed asset to attach it';
      }
    }

    const shelfTotalCount = Array.isArray(stashItems) ? stashItems.length : 0;
    const libTotalCount = (typeof mediaLibraryItems !== 'undefined' && Array.isArray(mediaLibraryItems)) ? mediaLibraryItems.length : 0;
    const activeTotalCount = scope === 'library' ? libTotalCount : shelfTotalCount;
    const pickerShelfMatchCount = pickerSession ? countPickerMatchingShelfItems() : 0;
    if (toggleCountEl) toggleCountEl.textContent = String(shelfTotalCount);
    if (countEl) {
      countEl.textContent = String(activeTotalCount);
      countEl.hidden = activeTotalCount === 0;
    }
    if (scopeShelfBadgeEl) {
      const showPickerBadge = Boolean(pickerSession && pickerShelfMatchCount > 0);
      scopeShelfBadgeEl.textContent = String(pickerShelfMatchCount);
      scopeShelfBadgeEl.hidden = !showPickerBadge;
    }

    const style = resolveDrawerStyle();
    const viewMode = resolveStashViewMode();
    const gridSize = resolveStashGridSize();
    drawer.dataset.drawerStyle = style;
    drawer.dataset.stashView = viewMode;
    drawer.dataset.stashGridSize = gridSize;
    if (toggle) toggle.dataset.drawerStyle = style;

    if (optionsBtn) optionsBtn.hidden = (style === 'minimal');
    if (style === 'minimal' && optionsPopover && !optionsPopover.hidden) {
      setOptionsOpen(false);
    }
    if (viewSwitchEl) {
      viewSwitchEl.hidden = (style !== 'minimal');
      viewSwitchEl.querySelectorAll('[data-drawer-slot]').forEach(slot => {
        const active = slot.dataset.drawerSlot === viewMode;
        slot.classList.toggle('is-anchor', active);
        const btn = slot.querySelector('[data-stash-view]');
        if (btn) {
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
      });
    }
    const hideGridSize = (style !== 'minimal' || viewMode !== 'grid');
    if (sizeSwitchEl) {
      sizeSwitchEl.hidden = hideGridSize;
      sizeSwitchEl.dataset.gridSize = gridSize;
      const szLabel = gridSize === 'sm'
        ? 'Small grid (click to resize)'
        : (gridSize === 'lg' ? 'Large grid (click to resize)' : 'Medium grid (click to resize)');
      sizeSwitchEl.title = szLabel;
      sizeSwitchEl.setAttribute('aria-label', szLabel);
    }
    if (typeof window.syncStashCarouselDrawers === 'function') {
      window.syncStashCarouselDrawers();
    }

    const q = searchQuery.trim();
    const isViewAll = !q && resolveStashViewAll();
    drawer.dataset.stashViewAll = isViewAll ? '1' : '0';
    renderBreadcrumbs(style);

    const siftList = activeSiftItems();
    const showRail = style === 'tactile' && (Boolean(activeFolderId) || isViewAll || Boolean(q)) && siftList.length > 0;
    if (rail) rail.hidden = !showRail;

    if (activeSiftIdx >= siftList.length) activeSiftIdx = Math.max(0, siftList.length - 1);
    if (hoveredSiftIdx >= siftList.length) hoveredSiftIdx = -1;

    const uploadCtaHTML = (scope === 'library' || (activeFolderId && typeof getStashFolderCategoryKind === 'function' && getStashFolderCategoryKind(activeFolderId, scope) === 'media'))
      ? `<button type="button" class="stash-empty-upload-btn" data-stash-empty-upload="1">Upload files</button>`
      : '';

    // Global search view (consistent across all 4 modes)
    if (q) {
      const hitStacks = groupForDrawerDisplay(searchItemsGlobal(q, scope), scope);
      if (!hitStacks.length) {
        body.innerHTML = `<div class="stash-empty">${emptySVG}<div class="stash-empty-title">No matching ${scope === 'library' ? 'assets' : 'blocks'}</div><div class="stash-empty-sub">Try another keyword or clear the search box.</div></div>`;
        focusInlineInputIfAny();
        return;
      }
      if (style === 'tactile') {
        body.innerHTML = `<div class="stash-sift-well"><div class="stash-sift-stage">${hitStacks.map((g, idx) => renderSiftCardHTML(g.item, idx, true, g.count)).join('')}</div></div>`;
        applySiftTransforms(Array.from(body.querySelectorAll('.stash-sift-card')), hitStacks.length);
      } else {
        body.innerHTML = `<div class="stash-min-list">${hitStacks.map((g, i) => renderMinimalRow(g.item, i, true, g.count)).join('')}</div>`;
        hydrateMinimalCanvasCards(hitStacks.map(g => g.item));
      }
      focusInlineInputIfAny();
      return;
    }

    // Flat "View all" mode
    if (isViewAll) {
      const allStacks = groupForDrawerDisplay(curItems(scope).slice(), scope);
      const navAttr = minNavDir !== 'none' ? ` data-min-nav="${minNavDir}"` : '';
      minNavDir = 'none';
      if (!allStacks.length) {
        const emptyTitle = scope === 'library' ? 'Your Library is empty' : 'Nothing saved yet';
        const emptySub = scope === 'library'
          ? 'Upload reusable images, audio, videos, or PDFs — or drag media here from the canvas.'
          : 'Drag blocks from the canvas or upload files to keep them handy here.';
        const emptyHtml = `<div class="stash-empty"><span class="stash-empty-badge">${emptySVG}</span><div class="stash-empty-title">${emptyTitle}</div><div class="stash-empty-sub">${emptySub}</div>${uploadCtaHTML}</div>`;
        body.innerHTML = style === 'minimal' ? `<div class="stash-min-view"${navAttr}>${emptyHtml}</div>` : emptyHtml;
        focusInlineInputIfAny();
        return;
      }
      if (style === 'minimal') {
        body.innerHTML = `<div class="stash-min-view"${navAttr}><div class="stash-min-list">${allStacks.map((g, i) => renderMinimalRow(g.item, i, false, g.count)).join('')}</div></div>`;
        hydrateMinimalCanvasCards(allStacks.map(g => g.item));
      } else if (style === 'tactile') {
        body.innerHTML = `<div class="stash-sift-well"><div class="stash-sift-stage">${allStacks.map((g, idx) => renderSiftCardHTML(g.item, idx, true, g.count)).join('')}</div></div>`;
        applySiftTransforms(Array.from(body.querySelectorAll('.stash-sift-card')), allStacks.length);
      } else if (style === 'birdseye') {
        body.innerHTML = `<div class="stash-bird-box"><div class="stash-flat-grid">${allStacks.map((g, idx) => {
          const it = g.item;
          const isPng = Boolean(it.kind === 'media' && it.meta?.isPng);
          const isAudio = it.kind === 'media' && it.meta?.mediaType === 'audio';
          const isVideoActive = it.kind === 'media' && it.meta?.mediaType === 'video' && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === it.id && drawerVideoPreview.scope === scope);
          const rot = ((idx % 3 === 0 ? -1.4 : (idx % 3 === 1 ? 1.1 : -0.5))).toFixed(1);
          const kLabel = it.kind === 'media'
            ? (it.meta?.mediaType || 'Media')
            : (it.kind === 'text' ? (it.meta?.subType || 'Text') : (it.kind === 'container' && it.meta?.subType === 'section' ? 'Section' : it.kind));
          const pickerDimCls = (pickerSession && !itemMatchesPickerType(it, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
          const stackCls = g.count > 1 ? ' is-stacked' : '';
          const stackAttrs = g.count > 1 ? ` data-stack-depth="${Math.min(3, g.count)}" data-stack-count="${g.count}"` : '';
          const isAudioPlaying = isAudio && drawerAudio.itemId === it.id && drawerAudio.scope === scope && drawerAudio.playing;
          const playBtn = buildDrawerPlayBtnHTML(it, scope);
          return `
            <div class="stash-flat-card${pickerDimCls}${stackCls}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}" data-stash-id="${esc(it.id)}" data-row-idx="${idx}"${stackAttrs} style="--flat-rot:${rot}deg;">
              ${isVideoActive ? buildDrawerInlineVideoStageHTML(it, scope) : `<div class="stash-flat-thumb${isPng ? ' is-png' : ''}">${renderMiniPreview(it, 'md')}${playBtn}</div>`}
              ${buildDrawerStackBadgeHTML(g.count)}
              ${itemNameOrRenameHTML(it, 'stash-flat-title', true)}
              ${isAudio ? buildDrawerInlineAudioBarHTML(it, scope) : ''}
              <div class="stash-flat-foot">
                <span class="stash-flat-kind">${esc(kLabel)}</span>
                <span class="stash-flat-acts">
                  ${isAudio ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(it.id)}" title="Rename track">${renameSVG}</button>` : ''}
                  <button type="button" class="stash-act-btn" data-stash-act="remove" data-stash-id="${esc(it.id)}" title="Remove">${delSVG}</button>
                </span>
              </div>
            </div>
          `;
        }).join('')}</div></div>`;
      } else {
        body.innerHTML = `<div class="stash-cab-card-list">${allStacks.map((g, idx) => {
          const it = g.item;
          const isPng = Boolean(it.kind === 'media' && it.meta?.isPng);
          const isAudio = it.kind === 'media' && it.meta?.mediaType === 'audio';
          const isVideoActive = it.kind === 'media' && it.meta?.mediaType === 'video' && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === it.id && drawerVideoPreview.scope === scope);
          const isAudioPlaying = isAudio && drawerAudio.itemId === it.id && drawerAudio.scope === scope && drawerAudio.playing;
          const pickerDimCls = (pickerSession && !itemMatchesPickerType(it, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
          const stackCls = g.count > 1 ? ' is-stacked' : '';
          const stackAttrs = g.count > 1 ? ` data-stack-depth="${Math.min(3, g.count)}" data-stack-count="${g.count}"` : '';
          const playBtn = buildDrawerPlayBtnHTML(it, scope);
          return `
            <div class="stash-cab-card${pickerDimCls}${stackCls}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}" data-stash-id="${esc(it.id)}" data-row-idx="${idx}"${stackAttrs}>
              ${isVideoActive ? buildDrawerInlineVideoStageHTML(it, scope) : `<div class="stash-cab-thumb${isPng ? ' is-png' : ''}">${renderMiniPreview(it, 'sm')}${playBtn}</div>`}
              ${buildDrawerStackBadgeHTML(g.count)}
              <div class="stash-min-info">
                ${itemNameOrRenameHTML(it, 'stash-min-title', true)}
                <div class="stash-min-meta">${esc(formatStashMeta(it))}</div>
                ${isAudio ? buildDrawerInlineAudioBarHTML(it, scope) : ''}
              </div>
              <div class="stash-sift-actions">
                ${isAudio ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(it.id)}" title="Rename track">${renameSVG}</button>` : ''}
                <button type="button" class="stash-act-btn" data-stash-act="remove" data-stash-id="${esc(it.id)}" title="Remove">${delSVG}</button>
              </div>
            </div>
          `;
        }).join('')}</div>`;
      }
      syncFocusHighlightInDrawer();
      focusInlineInputIfAny();
      return;
    }

    // ---- MODE 1: Minimalist ----
    if (style === 'minimal') {
      const isGrid = viewMode === 'grid';
      const folders = getStashFolderChildren(activeFolderId, scope);
      const items = activeFolderId ? itemsInFolder(activeFolderId, { recursive: false, scope }) : [];
      const navAttr = minNavDir !== 'none' ? ` data-min-nav="${minNavDir}"` : '';
      minNavDir = 'none';
      const foldersHTML = folders.map((f, idx) => {
        const isRootCat = typeof isRootCategoryFolder === 'function' && isRootCategoryFolder(f, scope);
        const isSys = isProtectedFolder(f);
        const swatches = folderPeekSwatches(f.id, 3);
        const peeksHTML = swatches.map((p, pi) => {
          const spread = swatches.length === 1 ? 0 : (pi - (swatches.length - 1) / 2);
          const rot = (spread * 5.5).toFixed(1);
          const rotHov = (spread * 10.5).toFixed(1);
          const xOff = (spread * 4.2).toFixed(1);
          return `<span class="stash-min-peek${p.round ? ' is-audio-sleeve' : ''}${p.img ? ' has-img' : ''}" style="--p-col:${esc(p.color)};--p-rot:${rot}deg;--p-rot-hov:${rotHov}deg;--p-x:${xOff}px;--p-i:${pi};">${p.img ? `<img ${resolveDrawerImgAttrs(p.img, p.thumb || '')} alt="" draggable="false" />` : ''}</span>`;
        }).join('');
        const staggerIdx = Math.min(idx, 7);
        const canAddSub = typeof canCreateSubfolderIn === 'function' ? canCreateSubfolderIn(f, scope) : true;
        const actionsHTML = (!canAddSub && isSys) ? '' : `
          <div class="stash-row-actions">
            ${canAddSub ? `<button type="button" class="stash-act-btn" data-folder-act="new-sub" data-folder-id="${esc(f.id)}" title="New subfolder" aria-label="New subfolder">+</button>` : ''}
            ${!isSys ? `<button type="button" class="stash-act-btn" data-folder-act="rename" data-folder-id="${esc(f.id)}" title="Rename" aria-label="Rename">${renameSVG}</button>` : ''}
            ${!isSys && curFolders(scope).length > 1 ? `<button type="button" class="stash-act-btn is-danger" data-folder-act="delete" data-folder-id="${esc(f.id)}" title="Delete" aria-label="Delete">${delSVG}</button>` : ''}
          </div>
        `;
        const isRenaming = !isSys && renamingFolderId === f.id;
        if (isGrid) {
          return `
            <div class="stash-min-folder-row is-grid-folder${swatches.length ? ' has-peeks' : ''}${isRootCat ? ' is-root-category' : ''}${isSys ? ' is-system-folder' : ''}${isRenaming ? ' is-renaming' : ''}" data-open-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}" style="--row-i:${staggerIdx};">
              <span class="stash-min-folder-stack" aria-hidden="true">
                ${folderBackSVG}
                <span class="stash-min-folder-peeks">${peeksHTML}</span>
                <span class="stash-min-folder-front"></span>
              </span>
              <div class="stash-min-title">${folderNameOrRenameHTML(f, '')}</div>
              ${actionsHTML}
            </div>
          `;
        }
        const cnt = countStashItemsInFolder(f.id, { recursive: true, scope });
        const subCnt = getStashFolderChildren(f.id, scope).length;
        const metaParts = [cnt === 0 ? 'Empty' : (cnt === 1 ? '1 item' : `${cnt} items`)];
        if (subCnt > 0) metaParts.push(subCnt === 1 ? '1 folder' : `${subCnt} folders`);
        return `
          <div class="stash-min-folder-row${swatches.length ? ' has-peeks' : ''}${isRootCat ? ' is-root-category' : ''}${isSys ? ' is-system-folder' : ''}${isRenaming ? ' is-renaming' : ''}" data-open-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}" style="--row-i:${staggerIdx};">
            <span class="stash-min-folder-stack" aria-hidden="true">
              ${folderBackSVG}
              <span class="stash-min-folder-peeks">${peeksHTML}</span>
              <span class="stash-min-folder-front"></span>
            </span>
            <div class="stash-min-info">
              <div class="stash-min-title">${folderNameOrRenameHTML(f, '')}</div>
              <div class="stash-min-meta"><span>${esc(metaParts.join(' · '))}</span></div>
            </div>
            <div class="stash-min-folder-tail">
              <span class="stash-min-folder-chev">${chevronSVG}</span>
              ${actionsHTML}
            </div>
          </div>
        `;
      }).join('');
      const itemStacks = groupForDrawerDisplay(items, scope);
      const itemsHTML = itemStacks.map((g, i) => renderMinimalRow(g.item, i, false, g.count)).join('');
      let inner = '';
      if (foldersHTML) inner += `<div class="stash-min-folders">${foldersHTML}</div>`;
      if (activeFolderId) {
        if (itemsHTML) {
          if (foldersHTML) inner += `<div class="stash-min-divider" role="separator"></div>`;
          inner += `<div class="stash-min-list">${itemsHTML}</div>`;
        } else if (!foldersHTML) {
          const emptySub = scope === 'library'
            ? 'Upload assets or drag media from the canvas to save a permanent copy here.'
            : 'Drag any matching block here to keep it handy.';
          inner += `<div class="stash-empty"><span class="stash-empty-badge">${emptySVG}</span><div class="stash-empty-title">Folder is empty</div><div class="stash-empty-sub">${emptySub}</div>${uploadCtaHTML}</div>`;
        }
      } else if (!foldersHTML) {
        inner += `<div class="stash-empty"><span class="stash-empty-badge">${emptySVG}</span><div class="stash-empty-title">Nothing saved yet</div><div class="stash-empty-sub">Drag blocks from the canvas to save them by type.</div>${uploadCtaHTML}</div>`;
      }
      body.innerHTML = `<div class="stash-min-view"${navAttr}>${inner}</div>`;
      hydrateMinimalCanvasCards(itemStacks.map(g => g.item));
      syncFocusHighlightInDrawer();
      focusInlineInputIfAny();
      return;
    }

    // ---- MODE 2: Paper Folders ----
    if (style === 'tactile') {
      if (!activeFolderId) {
        const roots = getStashFolderChildren(null, scope);
        const stackHTML = roots.map((f, idx) => {
          const cnt = countStashItemsInFolder(f.id, { recursive: true, scope });
          const subCount = getStashFolderChildren(f.id, scope).length;
          const earX = 12 + (idx % 3) * 62;
          const peeks = folderPeekSwatches(f.id, 4).map((p, pi) => {
            const rot = (-3 + pi * 2.1).toFixed(1);
            const rotHov = (-5.5 + pi * 3.8).toFixed(1);
            return `<span class="stash-paper-peek-sheet" style="--p-col:${esc(p.color)};--p-rot:${rot}deg;--p-rot-hov:${rotHov}deg;">${p.img ? `<img ${resolveDrawerImgAttrs(p.img, p.thumb || '')} alt="" draggable="false" />` : ''}</span>`;
          }).join('');
          const metaParts = [cnt === 1 ? '1 item' : `${cnt} items`];
          if (subCount > 0) metaParts.push(subCount === 1 ? '1 subfolder' : `${subCount} subfolders`);
          return `
            <div class="stash-paper-folder" data-open-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}" style="--ear-x:${earX}px;">
              <div class="stash-paper-peeks">${peeks}</div>
              <div class="stash-paper-folder-ear">${esc(f.name)}</div>
              <div class="stash-paper-folder-front">
                <div class="stash-min-info">
                  ${folderNameOrRenameHTML(f, 'stash-paper-folder-name')}
                  <div class="stash-paper-folder-meta">${esc(metaParts.join(' · '))}</div>
                </div>
                ${folderActionButtonsHTML(f)}
              </div>
            </div>
          `;
        }).join('');
        body.innerHTML = `<div class="stash-paper-folders-stack">${stackHTML}</div>`;
        focusInlineInputIfAny();
        return;
      }
      const itemStacks = groupForDrawerDisplay(itemsInFolder(activeFolderId, { recursive: false, scope }), scope);
      const subStrip = renderSubtabStrip(activeFolderId);
      const wellBody = itemStacks.length
        ? `<div class="stash-sift-stage">${itemStacks.map((g, idx) => renderSiftCardHTML(g.item, idx, false, g.count)).join('')}</div>`
        : `<div class="stash-empty">${emptySVG}<div class="stash-empty-title">Empty paper folder</div><div class="stash-empty-sub">Drag any matching item directly into this folder or upload files above.</div>${uploadCtaHTML}</div>`;
      body.innerHTML = `${subStrip}<div class="stash-sift-well">${wellBody}</div>`;
      if (itemStacks.length) applySiftTransforms(Array.from(body.querySelectorAll('.stash-sift-card')), itemStacks.length);
      focusInlineInputIfAny();
      return;
    }

    // ---- MODE 3: Bird's-Eye Tray ----
    if (style === 'birdseye') {
      const folders = getStashFolderChildren(activeFolderId, scope);
      const spinesHTML = folders.map(f => {
        const cnt = countStashItemsInFolder(f.id, { recursive: true, scope });
        const slivers = folderPeekSwatches(f.id, 5).map(p => `<span class="stash-spine-sliver" style="--p-col:${esc(p.color)};">${p.img ? `<img ${resolveDrawerImgAttrs(p.img, p.thumb || '')} alt="" draggable="false" />` : ''}</span>`).join('');
        return `
          <div class="stash-spine" data-open-folder="${esc(f.id)}" data-folder-drop-id="${esc(f.id)}">
            <div class="stash-spine-body">
              <div class="stash-spine-top">
                <div class="stash-spine-tab">
                  ${folderNameOrRenameHTML(f, 'stash-spine-name')}
                  <span class="stash-spine-cnt">${cnt}</span>
                </div>
                ${folderActionButtonsHTML(f)}
              </div>
              <div class="stash-spine-slivers">${slivers || '<span class="stash-spine-sliver" style="--p-col:#e8e8e2;"></span>'}</div>
            </div>
          </div>
        `;
      }).join('');

      let inner = '';
      if (spinesHTML) inner += `<div class="stash-bird-spines">${spinesHTML}</div>`;
      if (activeFolderId) {
        const itemStacks = groupForDrawerDisplay(itemsInFolder(activeFolderId, { recursive: false, scope }), scope);
        if (itemStacks.length) {
          inner += `<div class="stash-flat-grid">${itemStacks.map((g, idx) => {
            const it = g.item;
            const isPng = Boolean(it.kind === 'media' && it.meta?.isPng);
            const isAudio = it.kind === 'media' && it.meta?.mediaType === 'audio';
            const isVideoActive = it.kind === 'media' && it.meta?.mediaType === 'video' && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === it.id && drawerVideoPreview.scope === scope);
            const isAudioPlaying = isAudio && drawerAudio.itemId === it.id && drawerAudio.scope === scope && drawerAudio.playing;
            const rot = ((idx % 3 === 0 ? -1.4 : (idx % 3 === 1 ? 1.1 : -0.5))).toFixed(1);
            const kLabel = it.kind === 'media'
              ? (it.meta?.mediaType || 'Media')
              : (it.kind === 'text' ? (it.meta?.subType || 'Text') : (it.kind === 'container' && it.meta?.subType === 'section' ? 'Section' : it.kind));
            const pickerDimCls = (pickerSession && !itemMatchesPickerType(it, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
            const stackCls = g.count > 1 ? ' is-stacked' : '';
            const stackAttrs = g.count > 1 ? ` data-stack-depth="${Math.min(3, g.count)}" data-stack-count="${g.count}"` : '';
            const playBtn = buildDrawerPlayBtnHTML(it, scope);
            return `
              <div class="stash-flat-card${pickerDimCls}${stackCls}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}" data-stash-id="${esc(it.id)}" data-row-idx="${idx}"${stackAttrs} style="--flat-rot:${rot}deg;">
                ${isVideoActive ? buildDrawerInlineVideoStageHTML(it, scope) : `<div class="stash-flat-thumb${isPng ? ' is-png' : ''}">${renderMiniPreview(it, 'md')}${playBtn}</div>`}
                ${buildDrawerStackBadgeHTML(g.count)}
                ${itemNameOrRenameHTML(it, 'stash-flat-title', true)}
                ${isAudio ? buildDrawerInlineAudioBarHTML(it, scope) : ''}
                <div class="stash-flat-foot">
                  <span class="stash-flat-kind">${esc(kLabel)}</span>
                  <span class="stash-flat-acts">
                    ${isAudio ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(it.id)}" title="Rename track">${renameSVG}</button>` : ''}
                    <button type="button" class="stash-act-btn" data-stash-act="remove" data-stash-id="${esc(it.id)}" title="Remove">${delSVG}</button>
                  </span>
                </div>
              </div>
            `;
          }).join('')}</div>`;
        } else if (!spinesHTML) {
          inner += `<div class="stash-empty">${emptySVG}<div class="stash-empty-title">Empty tray slot</div><div class="stash-empty-sub">Drop items straight onto this tray or upload files.</div>${uploadCtaHTML}</div>`;
        }
      }
      body.innerHTML = `<div class="stash-bird-box">${inner}</div>`;
      syncFocusHighlightInDrawer();
      focusInlineInputIfAny();
      return;
    }

    // ---- MODE 4: Paper Drawers ----
    const roots = getStashFolderChildren(null, scope);
    const drawersHTML = roots.map(f => {
      const isOpen = openCabinetId === f.id;
      const totalCnt = countStashItemsInFolder(f.id, { recursive: true, scope });
      const notchDots = folderPeekSwatches(f.id, 3).map(p => `<span class="stash-peek-dot${p.round ? ' is-round' : ''}" style="--p-col:${esc(p.color)};"></span>`).join('');
      let trayHTML = '';
      if (isOpen) {
        const currentViewId = (cabinetSubFolderId && getStashFolder(cabinetSubFolderId, scope)) ? cabinetSubFolderId : f.id;
        const subStrip = renderSubtabStrip(currentViewId);
        const insideStacks = groupForDrawerDisplay(itemsInFolder(currentViewId, { recursive: false, scope }), scope);
        const listHTML = insideStacks.length
          ? `<div class="stash-cab-card-list">${insideStacks.map((g, idx) => {
              const it = g.item;
              const isPng = Boolean(it.kind === 'media' && it.meta?.isPng);
              const isAudio = it.kind === 'media' && it.meta?.mediaType === 'audio';
              const isVideoActive = it.kind === 'media' && it.meta?.mediaType === 'video' && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === it.id && drawerVideoPreview.scope === scope);
              const isAudioPlaying = isAudio && drawerAudio.itemId === it.id && drawerAudio.scope === scope && drawerAudio.playing;
              const pickerDimCls = (pickerSession && !itemMatchesPickerType(it, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
              const stackCls = g.count > 1 ? ' is-stacked' : '';
              const stackAttrs = g.count > 1 ? ` data-stack-depth="${Math.min(3, g.count)}" data-stack-count="${g.count}"` : '';
              const playBtn = buildDrawerPlayBtnHTML(it, scope);
              return `
                <div class="stash-cab-card${pickerDimCls}${stackCls}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}" data-stash-id="${esc(it.id)}" data-row-idx="${idx}"${stackAttrs}>
                  ${isVideoActive ? buildDrawerInlineVideoStageHTML(it, scope) : `<div class="stash-cab-thumb${isPng ? ' is-png' : ''}">${renderMiniPreview(it, 'sm')}${playBtn}</div>`}
                  ${buildDrawerStackBadgeHTML(g.count)}
                  <div class="stash-min-info">
                    ${itemNameOrRenameHTML(it, 'stash-min-title', true)}
                    <div class="stash-min-meta">${esc(formatStashMeta(it))}</div>
                    ${isAudio ? buildDrawerInlineAudioBarHTML(it, scope) : ''}
                  </div>
                  <div class="stash-sift-actions">
                    ${isAudio ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(it.id)}" title="Rename track">${renameSVG}</button>` : ''}
                    <button type="button" class="stash-act-btn" data-stash-act="remove" data-stash-id="${esc(it.id)}" title="Remove">${delSVG}</button>
                  </div>
                </div>
              `;
            }).join('')}</div>`
          : `<div class="stash-cab-empty">Drop items onto this drawer box or upload files above.</div>`;
        trayHTML = `<div class="stash-cab-tray">${subStrip}${listHTML}</div>`;
      }
      return `
        <section class="stash-cab-drawer${isOpen ? ' is-open' : ''}" data-folder-drop-id="${esc(f.id)}">
          <div class="stash-cab-head" data-toggle-cabinet="${esc(f.id)}" role="button" aria-expanded="${isOpen ? 'true' : 'false'}">
            <span class="stash-cab-notch" aria-hidden="true">${isOpen ? '' : notchDots}</span>
            <span class="stash-cab-label-plate">
              ${folderNameOrRenameHTML(f, 'stash-cab-name')}
              <span class="stash-cab-cnt">${totalCnt}</span>
            </span>
            ${folderActionButtonsHTML(f)}
          </div>
          ${trayHTML}
        </section>
      `;
    }).join('');
    body.innerHTML = `<div class="stash-cabinet">${drawersHTML}</div>`;
    syncFocusHighlightInDrawer();
    focusInlineInputIfAny();
  }

  function renderSiftCardHTML(item, idx, showFolderPill, stackCount = 1) {
    const scope = curScope();
    const isPng = Boolean(item.kind === 'media' && item.meta?.isPng);
    const isAudio = item.kind === 'media' && item.meta?.mediaType === 'audio';
    const isVideoActive = item.kind === 'media' && item.meta?.mediaType === 'video' && Boolean(drawerVideoPreview && drawerVideoPreview.itemId === item.id && drawerVideoPreview.scope === scope);
    const isAudioPlaying = isAudio && drawerAudio.itemId === item.id && drawerAudio.scope === scope && drawerAudio.playing;
    const kindLabel = item.kind === 'media'
      ? (item.meta?.mediaType || 'Media')
      : (item.kind === 'text' ? (item.meta?.subType || 'Text') : (item.kind === 'container' && item.meta?.subType === 'section' ? 'Section' : item.kind));
    const num = String(idx + 1).padStart(2, '0');
    const fName = showFolderPill ? (getStashFolder(getItemFolderId(item, scope), scope)?.name || '') : '';
    const pickerDimCls = (pickerSession && !itemMatchesPickerType(item, pickerSession.mediaType)) ? ' is-picker-dimmed' : '';
    const stackCls = stackCount > 1 ? ' is-stacked' : '';
    const stackAttrs = stackCount > 1 ? ` data-stack-depth="${Math.min(3, stackCount)}" data-stack-count="${stackCount}"` : '';
    const playBtn = buildDrawerPlayBtnHTML(item, scope);
    return `
      <article class="stash-sift-card is-kind-${esc(item.kind)}${pickerDimCls}${stackCls}${isAudioPlaying ? ' is-audio-playing' : ''}${isVideoActive ? ' is-video-preview-open' : ''}" data-stash-id="${esc(item.id)}" data-sift-idx="${idx}"${stackAttrs}>
        <div class="stash-sift-ear" title="Click to bring forward · Drag to reorder or move into a folder">
          <span class="stash-sift-ear-num">${num}</span>
          <span>${esc(fName || kindLabel)}</span>
        </div>
        ${buildDrawerStackBadgeHTML(stackCount)}
        ${isVideoActive ? buildDrawerInlineVideoStageHTML(item, scope) : `<div class="stash-sift-preview${isPng ? ' is-png' : ''}">${renderMiniPreview(item, 'lg')}${playBtn}</div>`}
        ${isAudio ? buildDrawerInlineAudioBarHTML(item, scope) : ''}
        <div class="stash-sift-foot">
          <div class="stash-sift-info">
            ${itemNameOrRenameHTML(item, 'stash-sift-title', true)}
            <div class="stash-sift-meta">${esc(formatStashMeta(item))}</div>
          </div>
          <div class="stash-sift-actions">
            ${isAudio ? `<button type="button" class="stash-act-btn" data-stash-act="rename" data-stash-id="${esc(item.id)}" aria-label="Rename track" title="Rename track">${renameSVG}</button>` : ''}
            <button type="button" class="stash-act-btn" data-stash-act="remove" data-stash-id="${esc(item.id)}" aria-label="Remove" title="Remove">${delSVG}</button>
          </div>
        </div>
      </article>
    `;
  }

  function focusInlineInputIfAny() {
    const renInp = body.querySelector('[data-item-rename-input], [data-rename-input]');
    if (renInp) {
      renInp.scrollIntoView({ block: 'nearest' });
      renInp.focus();
      renInp.select();
    }
  }

  function getActiveDropTargetFolder() {
    const scope = curScope();
    const style = resolveDrawerStyle();
    if (style === 'cabinet') {
      if (cabinetSubFolderId && getStashFolder(cabinetSubFolderId, scope)) return cabinetSubFolderId;
      if (openCabinetId && getStashFolder(openCabinetId, scope)) return openCabinetId;
      return null;
    }
    return activeFolderId || null;
  }

  // ---- Batch File Upload to IndexedDB (BOTH Shelf & Library — Safeguard #2) ----
  function detectUploadMediaType(file) {
    if (!file) return null;
    const t = String(file.type || '').toLowerCase();
    const nm = String(file.name || '').toLowerCase();
    if (t.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i.test(nm)) return 'image';
    if (t.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(nm)) return 'audio';
    if (t.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(nm)) return 'video';
    if (t === 'application/pdf' || /\.pdf$/i.test(nm)) return 'pdf';
    return null;
  }

  function generateImageThumbDataUrl(file, maxDim = 240) {
    return new Promise(resolve => {
      if (!file || typeof document === 'undefined' || typeof Image === 'undefined') {
        resolve('');
        return;
      }
      const ftype = String(file.type || '').toLowerCase();
      const objUrl = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
        ? URL.createObjectURL(file)
        : '';
      if (!objUrl) { resolve(''); return; }
      const img = new Image();
      img.onload = () => {
        try {
          const nw = img.naturalWidth || 1;
          const nh = img.naturalHeight || 1;
          const scale = Math.min(1, maxDim / Math.max(nw, nh));
          const cw = Math.max(1, Math.round(nw * scale));
          const ch = Math.max(1, Math.round(nh * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          if (!ctx) { URL.revokeObjectURL(objUrl); resolve(''); return; }
          ctx.drawImage(img, 0, 0, cw, ch);
          const isTransparent = ftype === 'image/png' || ftype === 'image/webp' || ftype === 'image/svg+xml' || /\.png$/i.test(file.name || '');
          const dataUrl = isTransparent
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.78);
          URL.revokeObjectURL(objUrl);
          resolve(dataUrl.length <= 42000 ? dataUrl : '');
        } catch (_) {
          URL.revokeObjectURL(objUrl);
          resolve('');
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve('');
      };
      img.src = objUrl;
    });
  }

  async function computeFileContentHash(file) {
    if (!file || typeof file.arrayBuffer !== 'function') return '';
    try {
      const buf = await file.arrayBuffer();
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
        const digest = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
      // Lightweight FNV-1a 64-bit-ish fallback when WebCrypto subtle is unavailable
      const bytes = new Uint8Array(buf);
      let h1 = 0x811c9dc5;
      let h2 = 0x9e3779b9;
      for (let i = 0; i < bytes.length; i++) {
        h1 ^= bytes[i];
        h1 = Math.imul(h1, 0x01000193);
        h2 ^= bytes[bytes.length - 1 - i];
        h2 = Math.imul(h2, 0x01000193);
      }
      return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}_${bytes.length}`;
    } catch (_) {
      return '';
    }
  }

  async function processDrawerUploadFiles(fileList, opts = {}) {
    const scope = opts.scope === 'library' ? 'library' : (opts.scope === 'shelf' ? 'shelf' : curScope());
    const targetFolderCtx = opts.activeFolderId !== undefined ? opts.activeFolderId : getActiveDropTargetFolder();
    const files = Array.from(fileList || []);
    if (!files.length) return [];
    const added = [];
    let skipped = 0;
    let duplicates = 0;
    let firstDuplicateItem = null;
    let failed = 0;

    for (const file of files) {
      const mediaType = detectUploadMediaType(file);
      if (!mediaType) {
        skipped++;
        continue;
      }
      try {
        const ftype = String(file.type || '').toLowerCase();
        const cleanTitle = String(file.name || '').replace(/\.[^.]+$/, '').trim().slice(0, 80) || 'Media';
        const contentHash = await computeFileContentHash(file);
        if (scope === 'library' && typeof findMediaLibraryDuplicate === 'function') {
          const existing = findMediaLibraryDuplicate({
            mediaType,
            contentHash,
            title: cleanTitle,
            mimeType: file.type || '',
            byteSize: file.size || 0
          });
          if (existing) {
            duplicates++;
            if (!firstDuplicateItem) firstDuplicateItem = existing;
            continue;
          }
        }
        const isPng = mediaType === 'image' && (ftype === 'image/png' || /\.png$/i.test(file.name || ''));
        const thumbSrc = mediaType === 'image' ? await generateImageThumbDataUrl(file, 240) : '';
        const saved = typeof putMediaBlob === 'function'
          ? await putMediaBlob(file, { mimeType: file.type, fileName: file.name, byteSize: file.size })
          : null;
        if (!saved || !saved.ref) {
          failed++;
          continue;
        }
        let wasDup = false;
        const item = typeof addUploadedMediaItemToDrawer === 'function'
          ? addUploadedMediaItemToDrawer({
              mediaType,
              src: mediaType === 'video' ? '' : saved.ref,
              embedUrl: (mediaType === 'video' || mediaType === 'pdf') ? saved.ref : '',
              thumbSrc,
              title: cleanTitle,
              mimeType: file.type || '',
              byteSize: file.size || 0,
              assetBlobId: saved.blobId,
              contentHash,
              fit: isPng ? 'contain' : 'cover'
            }, {
              scope,
              activeFolderId: targetFolderCtx,
              silent: true,
              onDuplicate: ex => {
                wasDup = true;
                duplicates++;
                if (!firstDuplicateItem) firstDuplicateItem = ex;
              }
            })
          : null;
        if (item) added.push(item);
        else if (wasDup) {
          if (typeof deleteMediaBlobIfUnreferenced === 'function' && saved.blobId) {
            deleteMediaBlobIfUnreferenced(saved.blobId);
          }
        } else failed++;
      } catch (err) {
        failed++;
      }
    }

    if (added.length) {
      if (scope === 'library' && typeof saveMediaLibrary === 'function') saveMediaLibrary();
      else if (typeof persist === 'function') persist();
      renderStashDrawer();
      const firstFolder = typeof getStashFolder === 'function' ? getStashFolder(added[0].folderId, scope) : null;
      const destLabel = firstFolder?.name
        ? `"${firstFolder.name}"`
        : (scope === 'library' ? 'Library' : 'Shelf');
      const dupSuffix = duplicates > 0 ? ` (${duplicates} already in Library)` : '';
      if (!opts.silent) {
        toast((added.length === 1
          ? `Added "${added[0].title}" to ${destLabel}`
          : `Added ${added.length} files to ${destLabel}`) + dupSuffix);
      }
      triggerStashReceivePulse(added[0].folderId, added[0].id);
    } else if (duplicates > 0) {
      if (!opts.silent) {
        toast(duplicates === 1 ? 'Already in Library' : `${duplicates} files already in Library`);
      }
      if (firstDuplicateItem) {
        triggerStashReceivePulse(firstDuplicateItem.folderId, firstDuplicateItem.id);
      }
    } else if (failed > 0) {
      toast('Could not save file — browser storage may be full');
    } else if (skipped > 0) {
      toast('Unsupported file type — upload images, audio, video, or PDFs');
    }
    return added;
  }

  window.saveUploadedFileToLibrary = file => processDrawerUploadFiles([file], { scope: 'library', activeFolderId: null });
  window.saveUploadedFilesToLibrary = files => processDrawerUploadFiles(files, { scope: 'library', activeFolderId: null });

  // ---- Contextual Picker Mode (Single-Click & Drag-and-Drop Attach) ----
  function extractMediaPayloadFromDrawerItem(item) {
    if (!item || item.kind !== 'media') return null;
    const root = Array.isArray(item.nodes)
      ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
      : null;
    const m = root?.media || item.meta || {};
    const mediaType = m.mediaType || item.meta?.mediaType || 'image';
    return {
      mediaType,
      src: m.src || item.meta?.src || '',
      embedUrl: m.embedUrl || item.meta?.embedUrl || '',
      isDirectVideo: Boolean(m.isDirectVideo || (mediaType === 'video' && typeof isIdbMediaRef === 'function' && isIdbMediaRef(m.embedUrl || ''))),
      url: m.url || '',
      coverSrc: m.coverSrc || item.meta?.coverSrc || '',
      title: m.title || item.title || '',
      artist: m.artist || item.meta?.artist || '',
      caption: m.caption || '',
      fit: m.fit || 'cover',
      items: Array.isArray(m.items) ? structuredClone(m.items) : [],
      thumbSrc: item.thumbSrc || item.meta?.thumbSrc || ''
    };
  }

  function closeMediaPickerSession(opts = {}) {
    if (!pickerSession) return;
    pickerSession = null;
    drawer.classList.remove('is-picker-mode');
    if (pickerBarEl) pickerBarEl.hidden = true;
    if (!opts.silent) renderStashDrawer();
  }
  window.closeMediaPickerSession = closeMediaPickerSession;

  function openMediaPickerSession(cfg = {}) {
    const mediaType = cfg.mediaType || 'image';
    pickerSession = {
      targetKind: cfg.targetKind || 'canvas-media',
      nodeId: cfg.nodeId || null,
      blockId: cfg.blockId || null,
      field: cfg.field || 'src',
      mediaType,
      accept: cfg.accept || 'image/*',
      multiple: Boolean(cfg.multiple),
      title: cfg.title || 'Choose Media',
      onDeviceUpload: typeof cfg.onDeviceUpload === 'function' ? cfg.onDeviceUpload : null
    };
    const catFolder = typeof inferDefaultFolderIdForKind === 'function'
      ? inferDefaultFolderIdForKind('media', mediaType === 'gallery' ? 'image' : mediaType, 'library')
      : 'lib_media_photos';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    setActiveDrawerScope('library', { folderId: catFolder, viewAll: false, silent: true });
    openStashDrawer();
  }
  window.openMediaPickerSession = openMediaPickerSession;

  function attachDrawerItemToTarget(item, sourceScope, target, opts = {}) {
    if (!item || !target) return false;
    const payload = extractMediaPayloadFromDrawerItem(item);
    if (!payload) return false;

    let applied = false;
    if (target.targetKind === 'card-image') {
      if (payload.mediaType !== 'image' || !payload.src) return false;
      updateCardCustomBlock(target.nodeId, target.blockId, { [target.field || 'src']: payload.src });
      applied = true;
    } else if (target.targetKind === 'audio-cover') {
      if (payload.mediaType !== 'image' || !payload.src) return false;
      const found = typeof findAudioBlockEntry === 'function' ? findAudioBlockEntry(target.blockId || target.nodeId) : null;
      if (found && found.isCanvasAudio) {
        updateCanvasMedia(found.node.id, { coverSrc: payload.src });
        applied = true;
      } else if (found) {
        updateCardCustomBlock(found.node.id, found.id, { coverSrc: payload.src });
        applied = true;
      }
    } else if (target.targetKind === 'audio') {
      if (payload.mediaType !== 'audio' || !payload.src) return false;
      const found = typeof findAudioBlockEntry === 'function' ? findAudioBlockEntry(target.blockId || target.nodeId) : null;
      if (found && typeof patchAudioEntry === 'function') {
        patchAudioEntry(found, {
          src: payload.src,
          url: payload.url || '',
          title: payload.title || found.blk.title || 'Audio track',
          artist: payload.artist || found.blk.artist || '',
          coverSrc: payload.coverSrc || found.blk.coverSrc || '',
          currentTime: 0,
          duration: 0
        });
        const updated = findAudioBlockEntry(found.id);
        if (updated && typeof getOrCreateAudioState === 'function') {
          getOrCreateAudioState(updated.id, updated.blk);
          if (typeof syncSingleAudioPlayerDOM === 'function') syncSingleAudioPlayerDOM(updated.id);
        }
        applied = true;
      }
    } else if (target.targetKind === 'gallery') {
      if (payload.mediaType === 'image' && payload.src && typeof addImagesToCanvasGallery === 'function') {
        addImagesToCanvasGallery(target.nodeId, [{ src: payload.src, caption: payload.caption || '' }]);
        applied = true;
      } else if (payload.mediaType === 'gallery' && payload.items.length && typeof addImagesToCanvasGallery === 'function') {
        addImagesToCanvasGallery(target.nodeId, payload.items.map(it => ({ src: it.src, caption: it.caption || '' })));
        applied = true;
      }
    } else if (target.targetKind === 'canvas-media') {
      const mn = node(target.nodeId);
      if (!mn || !isCanvasMedia(mn)) return false;
      const mt = payload.mediaType;
      if (mt === 'video' && payload.embedUrl) {
        updateCanvasMedia(mn.id, { mediaType: 'video', embedUrl: payload.embedUrl, isDirectVideo: payload.isDirectVideo, url: payload.url || '', src: '' });
        applied = true;
      } else if (mt === 'audio' && payload.src) {
        updateCanvasMedia(mn.id, { mediaType: 'audio', src: payload.src, title: payload.title || mn.media?.title || 'Audio track', artist: payload.artist || '', coverSrc: payload.coverSrc || mn.media?.coverSrc || '', url: payload.url || '', embedUrl: '', isDirectVideo: false });
        applied = true;
      } else if (mt === 'pdf' && payload.src) {
        updateCanvasMedia(mn.id, { mediaType: 'pdf', src: payload.src, embedUrl: payload.src, title: payload.title || 'PDF Document', url: payload.url || '', isDirectVideo: false });
        applied = true;
      } else if (mt === 'image' && payload.src) {
        updateCanvasMedia(mn.id, { mediaType: 'image', src: payload.src, url: payload.url || '', embedUrl: '', isDirectVideo: false, fit: payload.fit || 'cover' });
        applied = true;
      } else if (mt === 'gallery' && payload.items.length) {
        updateCanvasMedia(mn.id, { mediaType: 'gallery', items: payload.items });
        applied = true;
      }
    }

    if (!applied) return false;
    if (sourceScope === 'shelf' && !opts.keepInShelf && typeof removeStashItem === 'function') {
      removeStashItem(item.id, { skipHistory: true, silent: true, scope: 'shelf' });
    }
    if (pickerSession && pickerSession.nodeId === target.nodeId) {
      closeMediaPickerSession({ silent: true });
    }
    renderStashDrawer();
    toast(sourceScope === 'library' ? `Attached copy of "${item.title}"` : `Attached "${item.title}"`);
    return true;
  }

  function tryAttachDrawerMediaAtClient(clientX, clientY, item, sourceScope, opts = {}) {
    if (!item || item.kind !== 'media' || typeof document === 'undefined' || !document.elementsFromPoint) return false;
    const mt = item.meta?.mediaType || 'image';
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      if (el.closest?.('#stash-drawer, .drag-ghost')) continue;
      // 1. Audio cover drop zone (Vinyl Sleeve / Vinyl / Editorial cover)
      const coverZone = el.closest?.('[data-audio-cover-drop]');
      if (coverZone && mt === 'image') {
        return attachDrawerItemToTarget(item, sourceScope, {
          targetKind: 'audio-cover',
          nodeId: coverZone.dataset.blkNode,
          blockId: coverZone.dataset.blkId
        }, opts);
      }
      // 2. Stationery / widget image slot
      const cwImg = el.closest?.('[data-cw-img-drop]');
      if (cwImg && mt === 'image') {
        return attachDrawerItemToTarget(item, sourceScope, {
          targetKind: 'card-image',
          nodeId: cwImg.dataset.blkNode,
          blockId: cwImg.dataset.blkId,
          field: cwImg.dataset.blkField || 'src'
        }, opts);
      }
      // 3. Card embedded media block (image / audio / video)
      const cardMediaBlk = el.closest?.('.card-media-block[data-custom-block]');
      if (cardMediaBlk) {
        const cKind = cardMediaBlk.dataset.customKind;
        const cNodeId = cardMediaBlk.dataset.customNode;
        const cBlkId = cardMediaBlk.dataset.customBlock;
        if (cKind === 'image' && mt === 'image') {
          return attachDrawerItemToTarget(item, sourceScope, { targetKind: 'card-image', nodeId: cNodeId, blockId: cBlkId, field: 'src' }, opts);
        }
        if (cKind === 'audio' && mt === 'audio') {
          return attachDrawerItemToTarget(item, sourceScope, { targetKind: 'audio', nodeId: cNodeId, blockId: cBlkId }, opts);
        }
      }
      // 4. Standalone canvas media node (gallery add, audio replace, or empty/picker-targeted media slot)
      const cmNodeEl = el.closest?.('.node.is-canvas-media[data-id]');
      if (cmNodeEl) {
        const mn = node(cmNodeEl.dataset.id);
        if (!mn || !isCanvasMedia(mn)) continue;
        const targetMt = mn.media?.mediaType || 'image';
        const isPickerTarget = Boolean(pickerSession && pickerSession.nodeId === mn.id);
        const isEmptyTarget = cmNodeEl.classList.contains('is-empty');
        if (targetMt === 'gallery' && (mt === 'image' || mt === 'gallery')) {
          return attachDrawerItemToTarget(item, sourceScope, { targetKind: 'gallery', nodeId: mn.id }, opts);
        }
        if (targetMt === 'audio' && mt === 'audio') {
          return attachDrawerItemToTarget(item, sourceScope, { targetKind: 'audio', nodeId: mn.id, blockId: mn.id }, opts);
        }
        if ((isEmptyTarget || isPickerTarget) && itemMatchesPickerType(item, targetMt)) {
          return attachDrawerItemToTarget(item, sourceScope, { targetKind: 'canvas-media', nodeId: mn.id }, opts);
        }
      }
    }
    return false;
  }
  window.tryAttachDrawerMediaAtClient = tryAttachDrawerMediaAtClient;

  function triggerStashReceivePulse(folderId, savedItemId = null) {
    if (!drawer) return;
    let targetEl = null;
    if (savedItemId) {
      const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(savedItemId) : savedItemId;
      targetEl = drawer.querySelector(`[data-stash-id="${escId}"]`);
    }
    if (!targetEl && folderId) {
      const escFid = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(folderId) : folderId;
      const matches = Array.from(drawer.querySelectorAll(`[data-folder-drop-id="${escFid}"]`));
      targetEl = matches.find(el => !el.classList.contains('stash-crumb') && el.getBoundingClientRect().width > 0)
        || matches.find(el => el.getBoundingClientRect().width > 0)
        || null;
    }
    if (!targetEl) targetEl = drawer.querySelector('.stash-drawer-body') || drawer;
    if (!targetEl) return null;
    targetEl.classList.remove('is-stash-received');
    void targetEl.offsetWidth;
    targetEl.classList.add('is-stash-received');
    setTimeout(() => { targetEl?.classList.remove('is-stash-received'); }, 380);
    return targetEl;
  }

  function settleGhostToStash(ghost, folderId = null, savedItemId = null) {
    if (!ghost) return;
    drawer?.classList.remove('is-edge-crossing', 'is-open-folder-drop');
    syncMinimalIncomingDropSlot(false, 0);
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      triggerStashReceivePulse(folderId, savedItemId);
      ghost.remove();
      return;
    }

    if (savedItemId && drawer && drawer.classList.contains('open') && resolveDrawerStyle() === 'minimal') {
      const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(savedItemId) : savedItemId;
      const landedRow = drawer.querySelector(`.stash-min-row[data-stash-id="${escId}"]`);
      const landedCard = landedRow
        ? (landedRow.querySelector('.stash-min-card-scaler > .stash-replica-composite, .stash-min-card-scaler > .node') || landedRow.querySelector('.stash-min-card-stage'))
        : null;
      if (landedRow && landedCard) {
        const targetRect = landedCard.getBoundingClientRect();
        if (targetRect.width > 0 && targetRect.height > 0) {
          const ghostW = parseFloat(ghost.style.width) || ghost.offsetWidth || targetRect.width;
          const ghostH = parseFloat(ghost.style.height) || ghost.offsetHeight || targetRect.height;
          const scaleX = targetRect.width / Math.max(1, ghostW);
          const scaleY = targetRect.height / Math.max(1, ghostH);
          const landScale = Math.max(0.08, Math.min(1.08, Math.min(scaleX, scaleY)));
          const destX = (targetRect.left + targetRect.width / 2) - ghostW / 2;
          const destY = (targetRect.top + targetRect.height / 2) - ghostH / 2;

          landedRow.style.transition = 'none';
          landedRow.style.opacity = '0';
          ghost.classList.remove('is-lifting-from-stash', 'is-flying-to-canvas', 'is-media-insert-ghost', 'is-over-stash-threshold', 'settling', 'is-settling-to-stash');
          ghost.classList.add('is-settling-into-open-folder');
          void ghost.offsetWidth;
          ghost.style.transform = `translate3d(${destX.toFixed(1)}px, ${destY.toFixed(1)}px, 0) scale(${landScale.toFixed(4)}) rotate(0deg)`;

          let handedOff = false;
          const finishOpenDrop = () => {
            if (handedOff) return;
            handedOff = true;
            if (landedRow.isConnected) {
              landedRow.style.opacity = '';
              void landedRow.offsetHeight;
              landedRow.classList.add('is-just-landed');
              setTimeout(() => landedRow.classList.remove('is-just-landed'), 320);
            }
            ghost.remove();
            requestAnimationFrame(() => {
              if (landedRow.isConnected) landedRow.style.transition = '';
            });
          };
          ghost.addEventListener('transitionend', ev => {
            if (ev.target === ghost && ev.propertyName === 'transform') finishOpenDrop();
          });
          setTimeout(finishOpenDrop, 320);
          return;
        }
      }
    }

    const pulseEl = triggerStashReceivePulse(folderId, savedItemId);
    const pocketAnchor = pulseEl?.querySelector?.('.stash-min-folder-stack') || pulseEl;
    const anchor = pocketAnchor
      || (drawer && drawer.classList.contains('open') ? (drawer.querySelector('.stash-drawer-body') || drawer) : $('#stash-drawer-toggle'));
    const gr = ghost.getBoundingClientRect();
    const ar = anchor ? anchor.getBoundingClientRect() : null;
    const targetCx = ar && ar.width > 0 ? (ar.left + ar.width / 2) : (window.innerWidth - 160);
    const targetCy = ar && ar.height > 0 ? (ar.top + Math.min(ar.height * 0.45, 56)) : 220;
    const ghostW = parseFloat(ghost.style.width) || gr.width || 180;
    const ghostH = parseFloat(ghost.style.height) || gr.height || 80;
    const ghostCx = gr.left + (gr.width || 180) / 2;
    const entryDir = targetCx >= ghostCx ? 1 : -1;
    const tuckTilt = (entryDir * 2.2).toFixed(2);
    const destX = targetCx - ghostW / 2;
    const destY = targetCy - ghostH / 2 + 8;

    ghost.classList.remove('is-lifting-from-stash', 'is-flying-to-canvas', 'is-media-insert-ghost', 'is-over-stash-threshold', 'settling', 'is-settling-into-open-folder');
    ghost.classList.add('is-settling-to-stash');
    void ghost.offsetWidth;
    ghost.style.transform = `translate3d(${destX.toFixed(1)}px, ${destY.toFixed(1)}px, 0) scale(0.26) rotate(${tuckTilt}deg)`;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      ghost.remove();
    };
    ghost.addEventListener('transitionend', ev => {
      if (ev.target === ghost && ev.propertyName === 'transform') finish();
    });
    setTimeout(finish, 340);
  }

  window.renderStashDrawer = renderStashDrawer;
  window.openStashDrawer = openStashDrawer;
  window.closeStashDrawer = closeStashDrawer;
  window.hitStashDrawerAtClient = hitStashDrawerAtClient;
  window.hitStashFolderAtClient = hitStashFolderAtClient;
  window.setStashDropArmed = setStashDropArmed;
  window.settleGhostToStash = settleGhostToStash;
  window.getActiveStashFolderId = getActiveDropTargetFolder;

  // Header Scope Toggle (Shelf | Library), Upload button, Picker Strip
  scopeSwitchEl?.addEventListener('click', e => {
    const tab = e.target.closest('[data-drawer-scope]');
    if (!tab) return;
    setActiveDrawerScope(tab.dataset.drawerScope);
  });

  uploadBtn?.addEventListener('click', () => {
    if (!uploadInput) return;
    uploadInput.value = '';
    uploadInput.click();
  });

  uploadInput?.addEventListener('change', () => {
    const files = Array.from(uploadInput.files || []);
    uploadInput.value = '';
    if (!files.length) return;
    processDrawerUploadFiles(files, { scope: curScope(), activeFolderId: getActiveDropTargetFolder() });
  });

  pickerCloseBtn?.addEventListener('click', () => closeMediaPickerSession());

  pickerDeviceBtn?.addEventListener('click', () => {
    const cb = pickerSession?.onDeviceUpload;
    closeMediaPickerSession({ silent: false });
    if (typeof cb === 'function') cb();
  });

  // Toggle / close / search / + Folder
  toggle?.addEventListener('click', e => {
    e.stopPropagation();
    cancelStashEdgeAutoOpen();
    if (stashDrawerOpen) closeStashDrawer();
    else openStashDrawer();
  });
  closeBtn?.addEventListener('click', closeStashDrawer);
  optionsBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const isOpen = optionsPopover ? !optionsPopover.hidden : false;
    setOptionsOpen(!isOpen);
  });
  document.addEventListener('pointerdown', e => {
    if (!optionsPopover || optionsPopover.hidden) return;
    if (optionsPopover.contains(e.target) || optionsBtn?.contains(e.target)) return;
    setOptionsOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (optionsPopover && !optionsPopover.hidden) {
        setOptionsOpen(false);
      } else if (pickerSession) {
        closeMediaPickerSession();
      }
    }
  });
  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value || '';
    activeSiftIdx = 0;
    hoveredSiftIdx = -1;
    renderStashDrawer();
  });
  newFolderBtn?.addEventListener('click', () => {
    const scope = curScope();
    const style = resolveDrawerStyle();
    const targetParent = style === 'cabinet'
      ? (cabinetSubFolderId || openCabinetId || null)
      : (activeFolderId || null);
    if (targetParent === null && scope !== 'library') return;
    if (typeof canCreateSubfolderIn === 'function' && !canCreateSubfolderIn(targetParent, scope)) return;
    createAndRenameFolderInstant(targetParent);
  });

  viewSwitchEl?.addEventListener('click', e => {
    const apply = btn => {
      if (typeof setStashViewMode === 'function') setStashViewMode(btn.dataset.stashView);
      else { settings.stashViewMode = btn.dataset.stashView; renderStashDrawer(); }
    };
    if (typeof window.handleStashCarouselClick === 'function') {
      window.handleStashCarouselClick(viewSwitchEl, e, '[data-stash-view]', apply);
    } else {
      const btn = e.target.closest('[data-stash-view]');
      if (btn) apply(btn);
    }
  });

  sizeSwitchEl?.addEventListener('click', () => {
    const order = ['sm', 'md', 'lg'];
    const cur = resolveStashGridSize();
    const next = order[(order.indexOf(cur) + 1) % order.length];
    if (typeof setStashGridSize === 'function') setStashGridSize(next);
    else { settings.stashGridSize = next; renderStashDrawer(); }
  });

  foldersTabBtn?.addEventListener('click', () => {
    if (!resolveStashViewAll() && !activeFolderId && !openCabinetId) return;
    minNavDir = 'out';
    activeFolderId = null;
    openCabinetId = null;
    cabinetSubFolderId = null;
    renamingFolderId = null;
    activeSiftIdx = 0;
    hoveredSiftIdx = -1;
    if (typeof setStashViewAll === 'function') setStashViewAll(false);
    else { settings.stashViewAll = false; renderStashDrawer(); }
  });

  viewAllBtn?.addEventListener('click', () => {
    if (resolveStashViewAll()) return;
    minNavDir = 'in';
    renamingFolderId = null;
    activeSiftIdx = 0;
    hoveredSiftIdx = -1;
    if (typeof setStashViewAll === 'function') setStashViewAll(true);
    else { settings.stashViewAll = true; renderStashDrawer(); }
  });

  // Breadcrumb navigation
  crumbsEl?.addEventListener('click', e => {
    const cabRoot = e.target.closest('[data-nav-cabinet-root]');
    if (cabRoot) {
      if (resolveStashViewAll()) {
        if (typeof setStashViewAll === 'function') setStashViewAll(false, { silent: false });
        else settings.stashViewAll = false;
      }
      openCabinetId = null;
      cabinetSubFolderId = null;
      renamingFolderId = null;
      renderStashDrawer();
      return;
    }
    const cabBtn = e.target.closest('[data-nav-cabinet]');
    if (cabBtn) {
      if (resolveStashViewAll()) {
        if (typeof setStashViewAll === 'function') setStashViewAll(false);
        else settings.stashViewAll = false;
      }
      const fid = cabBtn.dataset.navCabinet;
      if (fid === openCabinetId) cabinetSubFolderId = null;
      else cabinetSubFolderId = fid;
      renamingFolderId = null;
      renderStashDrawer();
      return;
    }
    const btn = e.target.closest('[data-nav-folder]');
    if (!btn) return;
    const wasViewAll = resolveStashViewAll();
    if (wasViewAll) {
      if (typeof setStashViewAll === 'function') setStashViewAll(false, { silent: false });
      else settings.stashViewAll = false;
    }
    const nextFid = btn.dataset.navFolder || null;
    if (wasViewAll || nextFid !== activeFolderId) minNavDir = 'out';
    activeFolderId = nextFid;
    renamingFolderId = null;
    activeSiftIdx = 0;
    hoveredSiftIdx = -1;
    renderStashDrawer();
  });

  // Inline rename input handling (folders AND audio/library items)
  body.addEventListener('keydown', e => {
    const itemRenInp = e.target.closest('[data-item-rename-input]');
    if (itemRenInp) {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const sid = itemRenInp.dataset.itemRenameInput;
        const val = itemRenInp.value;
        renamingItemId = null;
        if (typeof renameStashItem === 'function') renameStashItem(sid, val, { scope: curScope() });
        renderStashDrawer();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        renamingItemId = null;
        renderStashDrawer();
      }
      return;
    }
    const renInp = e.target.closest('[data-rename-input]');
    if (renInp) {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const fid = renInp.dataset.renameInput;
        const val = renInp.value;
        renamingFolderId = null;
        renameStashFolder(fid, val, { scope: curScope() });
        renderStashDrawer();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        renamingFolderId = null;
        renderStashDrawer();
      }
      return;
    }
    if (resolveDrawerStyle() === 'tactile' && (activeFolderId || searchQuery.trim())) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepSift(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepSift(-1);
      }
    }
  });

  body.addEventListener('focusout', e => {
    const itemRenInp = e.target.closest('[data-item-rename-input]');
    if (itemRenInp) {
      const sid = itemRenInp.dataset.itemRenameInput;
      if (renamingItemId === sid) {
        const val = itemRenInp.value;
        renamingItemId = null;
        if (typeof renameStashItem === 'function') renameStashItem(sid, val, { scope: curScope() });
        renderStashDrawer();
      }
      return;
    }
    const renInp = e.target.closest('[data-rename-input]');
    if (!renInp) return;
    const fid = renInp.dataset.renameInput;
    if (renamingFolderId === fid) {
      const val = renInp.value;
      renamingFolderId = null;
      renameStashFolder(fid, val, { scope: curScope() });
      renderStashDrawer();
    }
  });

  body.addEventListener('dblclick', e => {
    const itemNameEl = e.target.closest('[data-item-dblrename]');
    if (itemNameEl) {
      e.stopPropagation();
      renamingFolderId = null;
      renamingItemId = itemNameEl.dataset.itemDblrename;
      renderStashDrawer();
      return;
    }
    const replicaAudioTitle = e.target.closest('.stash-min-card-stage [data-audio-title]');
    if (replicaAudioTitle) {
      const row = replicaAudioTitle.closest('[data-stash-id]');
      if (row && row.dataset.stashId) {
        e.stopPropagation();
        e.preventDefault();
        renamingFolderId = null;
        renamingItemId = row.dataset.stashId;
        renderStashDrawer();
        return;
      }
    }
    const nameEl = e.target.closest('[data-folder-dblrename]');
    if (!nameEl) return;
    e.stopPropagation();
    renamingItemId = null;
    renamingFolderId = nameEl.dataset.folderDblrename;
    renderStashDrawer();
  });

  // Sifting helpers
  function stepSift(delta) {
    const items = activeSiftItems();
    if (!items.length) return;
    activeSiftIdx = Math.max(0, Math.min(items.length - 1, activeSiftIdx + delta));
    hoveredSiftIdx = -1;
    applySiftTransforms(Array.from(body.querySelectorAll('.stash-sift-card')), items.length);
  }
  prevBtn?.addEventListener('click', () => stepSift(-1));
  nextBtn?.addEventListener('click', () => stepSift(1));

  body.addEventListener('wheel', e => {
    if (resolveDrawerStyle() !== 'tactile' || (!activeFolderId && !searchQuery.trim())) return;
    const items = activeSiftItems();
    if (items.length <= 1) return;
    e.preventDefault();
    const now = Date.now();
    if (now - wheelLock < 95) return;
    wheelLock = now;
    stepSift(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  body.addEventListener('pointerover', e => {
    if (resolveDrawerStyle() !== 'tactile' || dragOutState) return;
    const card = e.target.closest('.stash-sift-card');
    if (!card) return;
    const idx = Number(card.dataset.siftIdx);
    if (!Number.isFinite(idx) || idx === hoveredSiftIdx) return;
    hoveredSiftIdx = idx;
    const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
    applySiftTransforms(cards, cards.length);
  });

  body.addEventListener('pointerleave', () => {
    if (resolveDrawerStyle() !== 'tactile' || dragOutState) return;
    if (hoveredSiftIdx === -1) return;
    hoveredSiftIdx = -1;
    const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
    applySiftTransforms(cards, cards.length);
  });

  // Subtle pointer-tracked tactile surface sheen for Minimalist rows & folders
  body.addEventListener('pointermove', e => {
    if (resolveDrawerStyle() !== 'minimal' || dragOutState) return;
    const row = e.target.closest('.stash-min-row, .stash-min-folder-row');
    if (!row) return;
    const r = row.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const mx = ((e.clientX - r.left) / r.width) * 100;
    const my = ((e.clientY - r.top) / r.height) * 100;
    row.style.setProperty('--mx', `${mx.toFixed(1)}%`);
    row.style.setProperty('--my', `${my.toFixed(1)}%`);
  });

  // Click handling: folder open, cabinet toggle, folder actions, card actions, click-to-front
  body.addEventListener('click', e => {
    if (e.target.closest('[data-rename-input], [data-item-rename-input], .stash-inline-video-stage')) {
      e.stopPropagation();
      return;
    }
    // Native audio replica play/pause & seek inside Minimalist cards
    const replicaPlayBtn = e.target.closest('.stash-min-card-stage [data-audio-act="play"]');
    if (replicaPlayBtn) {
      e.stopPropagation();
      e.preventDefault();
      const row = replicaPlayBtn.closest('[data-stash-id]');
      const sid = row?.dataset.stashId;
      if (sid) {
        const scope = curScope();
        const item = curItems(scope).find(it => it && it.id === sid);
        if (item) toggleDrawerAudioPlayback(item, scope);
      }
      return;
    }
    const replicaSeekEl = e.target.closest('.stash-min-card-stage [data-audio-seek]');
    if (replicaSeekEl) {
      e.stopPropagation();
      e.preventDefault();
      const row = replicaSeekEl.closest('[data-stash-id]');
      const sid = row?.dataset.stashId;
      if (sid) {
        const r = replicaSeekEl.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        const scope = curScope();
        if (drawerAudio.el && drawerAudio.itemId === sid && drawerAudio.scope === scope && drawerAudio.duration > 0) {
          drawerAudio.el.currentTime = ratio * drawerAudio.duration;
          drawerAudio.currentTime = drawerAudio.el.currentTime;
          syncDrawerAudioPreviewDOM();
        } else {
          const item = curItems(scope).find(it => it && it.id === sid);
          if (item) {
            toggleDrawerAudioPlayback(item, scope).then(() => {
              if (drawerAudio.el && drawerAudio.itemId === sid && drawerAudio.duration > 0) {
                drawerAudio.el.currentTime = ratio * drawerAudio.duration;
                drawerAudio.currentTime = drawerAudio.el.currentTime;
                syncDrawerAudioPreviewDOM();
              }
            });
          }
        }
      }
      return;
    }
    // Let double-click on audio title rename cleanly without popping Focus Mode on click #1
    if (!pickerSession && e.target.closest('.stash-min-card-stage [data-audio-title], [data-item-dblrename]')) {
      e.stopPropagation();
      return;
    }
    const scrubEl = e.target.closest('[data-stash-audio-scrub]');
    if (scrubEl) {
      e.stopPropagation();
      const sid = scrubEl.dataset.stashAudioScrub;
      if (drawerAudio.el && drawerAudio.itemId === sid && drawerAudio.duration > 0) {
        const r = scrubEl.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        drawerAudio.el.currentTime = ratio * drawerAudio.duration;
        drawerAudio.currentTime = drawerAudio.el.currentTime;
        syncDrawerAudioPreviewDOM();
      }
      return;
    }
    if (suppressNextClick) {
      suppressNextClick = false;
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    const emptyUploadBtn = e.target.closest('[data-stash-empty-upload]');
    if (emptyUploadBtn) {
      e.stopPropagation();
      uploadBtn?.click();
      return;
    }
    const fAct = e.target.closest('[data-folder-act]');
    if (fAct) {
      e.stopPropagation();
      const act = fAct.dataset.folderAct;
      const fid = fAct.dataset.folderId;
      const scope = curScope();
      if (act === 'new-sub') {
        createAndRenameFolderInstant(fid || null);
      } else if (act === 'rename') {
        renamingItemId = null;
        renamingFolderId = fid;
        renderStashDrawer();
      } else if (act === 'delete') {
        const f = getStashFolder(fid, scope);
        if (deleteStashFolder(fid, { scope })) {
          if (activeFolderId === fid) activeFolderId = f?.parentId || null;
          if (openCabinetId === fid) { openCabinetId = null; cabinetSubFolderId = null; }
          if (cabinetSubFolderId === fid) cabinetSubFolderId = null;
          toast(`Removed folder "${f?.name || ''}"`);
        }
      }
      return;
    }
    const actBtn = e.target.closest('[data-stash-act]');
    if (actBtn) {
      e.stopPropagation();
      const act = actBtn.dataset.stashAct;
      const sid = actBtn.dataset.stashId;
      const scope = curScope();
      if (act === 'toggle-play') {
        const item = curItems(scope).find(it => it && it.id === sid);
        if (!item) return;
        const kind = actBtn.dataset.mediaKind || item.meta?.mediaType;
        if (kind === 'audio') toggleDrawerAudioPlayback(item, scope);
        else if (kind === 'video') toggleDrawerVideoPreview(item, scope);
        return;
      }
      if (act === 'stop-video') {
        stopDrawerVideoPreview();
        return;
      }
      if (act === 'rename') {
        renamingFolderId = null;
        renamingItemId = sid;
        renderStashDrawer();
        return;
      }
      if (act === 'remove') {
        const cardEl = actBtn.closest('[data-stack-count]');
        const prevStackCnt = cardEl ? (Number(cardEl.dataset.stackCount) || 1) : 1;
        if (drawerAudio.itemId === sid && drawerAudio.scope === scope) stopDrawerAudioPreview({ silent: true });
        if (drawerVideoPreview && drawerVideoPreview.itemId === sid && drawerVideoPreview.scope === scope) drawerVideoPreview = null;
        const wasFocused = stashFocusSession && stashFocusSession.stashId === sid && (stashFocusSession.scope || 'shelf') === scope;
        if (removeStashItem(sid, { scope })) {
          if (prevStackCnt > 1) toast(`Removed 1 from stack (${prevStackCnt - 1} left)`);
          else toast(scope === 'library' ? 'Deleted from Library' : 'Removed from shelf');
          if (wasFocused) handleFocusedItemRemoved(sid);
        }
      }
      return;
    }
    const cabToggle = e.target.closest('[data-toggle-cabinet]');
    if (cabToggle) {
      const fid = cabToggle.dataset.toggleCabinet;
      if (openCabinetId === fid) {
        openCabinetId = null;
        cabinetSubFolderId = null;
      } else {
        openCabinetId = fid;
        cabinetSubFolderId = null;
      }
      renderStashDrawer();
      return;
    }
    const openFld = e.target.closest('[data-open-folder]');
    if (openFld) {
      const fid = openFld.dataset.openFolder;
      if (resolveDrawerStyle() === 'cabinet') {
        cabinetSubFolderId = fid;
      } else {
        if (fid !== activeFolderId) minNavDir = 'in';
        activeFolderId = fid;
        activeSiftIdx = 0;
        hoveredSiftIdx = -1;
      }
      renderStashDrawer();
      return;
    }
    if (resolveDrawerStyle() === 'tactile') {
      const card = e.target.closest('.stash-sift-card');
      if (card) {
        const sid = card.dataset.stashId;
        if (pickerSession && sid) {
          const scope = curScope();
          const item = curItems(scope).find(it => it && it.id === sid);
          if (item && itemMatchesPickerType(item, pickerSession.mediaType)) {
            attachDrawerItemToTarget(item, scope, pickerSession);
          } else {
            toast('Select a matching media item');
          }
          return;
        }
        const idx = Number(card.dataset.siftIdx);
        if (Number.isFinite(idx) && idx !== activeSiftIdx) {
          activeSiftIdx = idx;
          hoveredSiftIdx = -1;
          const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
          applySiftTransforms(cards, cards.length);
          return;
        }
        if (sid) {
          const seqIds = Array.from(body.querySelectorAll('.stash-sift-card[data-stash-id]')).map(el => el.dataset.stashId).filter(Boolean);
          openStashFocus(sid, seqIds, { scope: curScope() });
        }
      }
      return;
    }
    const clickedItem = e.target.closest('.stash-min-row[data-stash-id], .stash-flat-card[data-stash-id], .stash-cab-card[data-stash-id]');
    if (clickedItem) {
      const sid = clickedItem.dataset.stashId;
      if (sid) {
        if (pickerSession) {
          const scope = curScope();
          const item = curItems(scope).find(it => it && it.id === sid);
          if (item && itemMatchesPickerType(item, pickerSession.mediaType)) {
            attachDrawerItemToTarget(item, scope, pickerSession);
          } else {
            toast('Select a matching media item');
          }
          return;
        }
        const seqIds = Array.from(body.querySelectorAll('.stash-min-row[data-stash-id], .stash-flat-card[data-stash-id], .stash-cab-card[data-stash-id]'))
          .map(el => el.dataset.stashId)
          .filter(Boolean);
        openStashFocus(sid, seqIds, { scope: curScope() });
      }
    }
  });

  // Unified drag controller:
  //  - Pull left outside drawer -> canvas (or table cell for media) using real canvas .drag-ghost physics
  //  - Drop on any folder/subfolder/tab/spine/drawer/breadcrumb -> moveStashItemToFolder with tactile tuck-in settle
  //  - Pull vertically inside tactile sifting well -> drag-to-sift or drag-to-reorder
  //  - Pull inside minimal / birdseye flat-lay / cabinet tray -> drag-to-reorder or file into folder
  function prefixReplicaSvgIds(rootEl, idPrefix) {
    if (!rootEl) return;
    rootEl.querySelectorAll('svg [id]').forEach(el => {
      const oldId = el.getAttribute('id');
      if (!oldId || oldId.startsWith(idPrefix)) return;
      const nextId = `${idPrefix}${oldId}`;
      el.setAttribute('id', nextId);
      rootEl.querySelectorAll('svg [fill], svg [mask], svg [clip-path], svg [filter], svg [href]').forEach(refEl => {
        ['fill', 'mask', 'clip-path', 'filter', 'href'].forEach(attr => {
          const v = refEl.getAttribute(attr);
          if (v && v.includes(`#${oldId}`)) refEl.setAttribute(attr, v.replaceAll(`#${oldId}`, `#${nextId}`));
        });
      });
    });
  }

  function cleanReplicaNodeEl(cardEl, idPrefix, forShelfReplica, markSelected = false) {
    if (!cardEl) return null;
    cardEl.classList.remove('is-drag-placeholder', 'is-freeform-lifted', 'is-resizing', 'show-under-preview', 'just-settled', 'is-dragging-raf', 'selected');
    if (!forShelfReplica && markSelected && !cardEl.classList.contains('is-page-block')) {
      cardEl.classList.add('selected');
    }
    cardEl.removeAttribute('data-id');
    cardEl.querySelectorAll('.fold-btn, .node-quick-add, .resize-handle, .under-header-preview, .pickup-surface, .cc-row-divider, .ls-video-trimbar, .ls-video-corner, .ls-video-surface, .cc-slot-quick-actions').forEach(el => el.remove());
    prefixReplicaSvgIds(cardEl, idPrefix);
    return cardEl;
  }

  function buildStashGhostCardNode(item, opts = {}) {
    const forShelfReplica = Boolean(opts.forShelfReplica);
    const idPrefix = opts.idPrefix || 'sg_';
    const rawNodes = Array.isArray(item?.nodes) && item.nodes.length ? item.nodes : null;
    if (rawNodes && typeof normalizeNode === 'function' && typeof cardMarkup === 'function') {
      try {
        const rawRoot = rawNodes.find(n => n && n.id === item.rootNodeId) || rawNodes[0];
        const seqSwatches = item?.layoutMeta?.seqSwatches || null;
        const previewNodes = rawNodes.filter(Boolean).map(rn => {
          const pn = normalizeNode(structuredClone(rn));
          pn._studioCard = true;
          if (seqSwatches && seqSwatches[rn.id]) {
            if (!pn.style || typeof pn.style !== 'object') pn.style = {};
            for (const [k, v] of Object.entries(seqSwatches[rn.id])) {
              if (pn.style[k] === undefined || pn.style[k] === '') pn.style[k] = v;
            }
          }
          return pn;
        });
        const previewRoot = previewNodes.find(n => n.id === rawRoot.id) || previewNodes[0];
        const isContainerRoot = typeof isCanvasContainer === 'function' && isCanvasContainer(previewRoot);

        // Use exact saved canvas geometry if present; compute isolated freeform layout for containers lacking saved positions
        const savedPos = item?.layoutPositions || null;
        const hasFullSaved = Boolean(savedPos && previewNodes.every(pn => savedPos[pn.id] && savedPos[pn.id].width > 0 && savedPos[pn.id].height > 0));
        let posMap = hasFullSaved ? savedPos : null;
        if (!posMap && isContainerRoot && typeof computeStashSubtreePositions === 'function') {
          posMap = computeStashSubtreePositions(previewNodes);
        }

        if (isContainerRoot) {
          const ordered = [...previewNodes].sort((a, b) => {
            const ac = isCanvasContainer(a) ? 0 : 1;
            const bc = isCanvasContainer(b) ? 0 : 1;
            if (ac !== bc) return ac - bc;
            return ((posMap?.[a.id]?.depth || 0) - (posMap?.[b.id]?.depth || 0));
          });
          let minX = Infinity, minY = Infinity, maxR = -Infinity, maxB = -Infinity;
          for (const pn of ordered) {
            const p = posMap?.[pn.id];
            if (!p) continue;
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x + p.width > maxR) maxR = p.x + p.width;
            if (p.y + p.height > maxB) maxB = p.y + p.height;
          }
          if (!Number.isFinite(minX)) minX = 0;
          if (!Number.isFinite(minY)) minY = 0;
          const groupW = Number.isFinite(maxR - minX) ? Math.max(120, Math.round(maxR - minX)) : 276;
          const groupH = Number.isFinite(maxB - minY) ? Math.max(64, Math.round(maxB - minY)) : 132;

          const composite = document.createElement('div');
          composite.className = 'stash-replica-composite';
          composite.style.width = `${groupW}px`;
          composite.style.height = `${groupH}px`;

          // Swap global `nodes` briefly so canvasContainerMarkup sees real children(n.id) (populated vs empty!) & parent references
          const prevNodes = nodes;
          try {
            nodes = previewNodes;
            ordered.forEach((pn, idx) => {
              const rawP = posMap?.[pn.id] || {
                x: 0,
                y: 0,
                width: isCanvasContainer(pn) ? (pn.container?.minWidth || 276) : (typeof nodeSize === 'function' ? nodeSize(pn).width : 220),
                height: isCanvasContainer(pn) ? (pn.container?.minHeight || 132) : (typeof nodeSize === 'function' ? nodeSize(pn).height : 80),
                depth: idx === 0 ? 0 : 1,
                branch: 0,
                side: 'right'
              };
              const relPos = {
                ...rawP,
                x: 0,
                y: 0,
                width: Math.max(40, Math.round(rawP.width)),
                height: Math.max(24, Math.round(rawP.height))
              };
              const isRootNode = pn.id === previewRoot.id;
              const html = cardMarkup(pn, relPos, (!forShelfReplica && isRootNode) ? new Set([pn.id]) : new Set());
              const wrap = document.createElement('div');
              wrap.innerHTML = html;
              const el = wrap.firstElementChild;
              if (!el) return;
              cleanReplicaNodeEl(el, `${idPrefix}c${idx}_`, forShelfReplica, isRootNode);
              el.style.width = `${relPos.width}px`;
              const isStandaloneReplicaMedia = typeof isCanvasMedia === 'function' && isCanvasMedia(pn) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(pn)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(pn)));
              if (isCanvasContainer(pn) || isStandaloneReplicaMedia) {
                el.style.height = `${relPos.height}px`;
                el.style.minHeight = `${relPos.height}px`;
                if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(pn)) {
                  const vsBaseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
                  el.style.setProperty('--vs-scale', String((relPos.width / vsBaseW).toFixed(4)));
                }
              } else {
                el.style.minHeight = `${relPos.height}px`;
              }
              const childWrap = document.createElement('div');
              childWrap.className = 'stash-replica-child';
              childWrap.style.left = `${Math.round(rawP.x - minX)}px`;
              childWrap.style.top = `${Math.round(rawP.y - minY)}px`;
              childWrap.style.zIndex = isCanvasContainer(pn) ? String(1 + (rawP.depth || 0)) : String(4 + (rawP.depth || 0));
              childWrap.appendChild(el);
              composite.appendChild(childWrap);
            });
          } finally {
            nodes = prevNodes;
          }
          return { el: composite, width: groupW, height: groupH, previewNode: previewRoot, isComposite: true };
        }

        // Single non-container item (Card, Media, Standalone Table, Text Block)
        const isTextBlockItem = Boolean(
          item?.kind === 'text' ||
          (typeof isPageTextBlock === 'function' && isPageTextBlock(previewRoot)) ||
          previewRoot?.isPageBlock
        );
        const rootSaved = posMap?.[previewRoot.id] || savedPos?.[previewRoot.id] || null;
        const sz = rootSaved
          ? { width: rootSaved.width, height: rootSaved.height }
          : (typeof nodeSize === 'function' ? nodeSize(previewRoot) : { width: 220, height: 120 });
        let targetW = Math.max(40, Math.round(sz.width || 220));
        let targetH = Math.max(32, Math.round(sz.height || 72));
        if (forShelfReplica && isTextBlockItem) {
          // Reflow full-width page text blocks into a crisp readable preview width instead of shrinking 860px to a 2px smudge
          targetW = Math.min(204, Math.max(148, targetW));
          targetH = 44;
          if (previewRoot.style && typeof previewRoot.style === 'object') {
            delete previewRoot.style.customWidth;
            delete previewRoot.style.customHeight;
          }
        }
        const exactPos = {
          x: 0,
          y: 0,
          width: targetW,
          height: targetH,
          depth: Number(rootSaved?.depth) || 1,
          branch: Number(rootSaved?.branch) || 0,
          side: rootSaved?.side || 'right'
        };
        const html = cardMarkup(previewRoot, exactPos, forShelfReplica ? new Set() : new Set([previewRoot.id]));
        const wrap = document.createElement('div');
        wrap.innerHTML = html;
        const cardEl = wrap.firstElementChild;
        if (cardEl) {
          cleanReplicaNodeEl(cardEl, idPrefix, forShelfReplica, true);
          cardEl.style.width = `${exactPos.width}px`;
          if (forShelfReplica && isTextBlockItem) {
            cardEl.classList.add('stash-text-replica-node');
            cardEl.style.height = 'auto';
            cardEl.style.minHeight = '42px';
          } else if (typeof isCanvasMedia === 'function' && isCanvasMedia(previewRoot) && (!(typeof isCanvasAudio === 'function' && isCanvasAudio(previewRoot)) || (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(previewRoot)))) {
            cardEl.style.height = `${exactPos.height}px`;
            cardEl.style.minHeight = `${exactPos.height}px`;
            if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(previewRoot)) {
              const vsBaseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
              cardEl.style.setProperty('--vs-scale', String((exactPos.width / vsBaseW).toFixed(4)));
            }
          } else {
            cardEl.style.minHeight = `${exactPos.height}px`;
          }
          return { el: cardEl, width: exactPos.width, height: exactPos.height, previewNode: previewRoot, isComposite: false, isTextReplica: Boolean(forShelfReplica && isTextBlockItem) };
        }
      } catch (_) {}
    }
    // Clean visual fallback for lightweight/custom stash entries
    const fallbackW = 220;
    const isDarkFill = isHexDark(item?.color || '#fafaf8');
    const wrap = document.createElement('div');
    const accent = itemAccentColor(item);
    wrap.innerHTML = `<div class="node${forShelfReplica ? '' : ' selected'}" style="width:${fallbackW}px;background:${esc(item?.color || '#fafaf8')};color:${isDarkFill ? '#fafaf8' : '#111111'};border-color:${isDarkFill ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)'};"><div class="node-body" style="padding:12px 14px;"><div style="display:flex;align-items:center;gap:8px;"><span style="width:10px;height:10px;border-radius:50%;flex-shrink:0;background:${esc(accent)};border:1px solid rgba(17,17,17,0.18);"></span><div class="node-title" style="font-weight:600;color:inherit;">${esc(item?.title || 'Card')}</div></div></div></div>`;
    return { el: wrap.firstElementChild, width: fallbackW, height: 64, previewNode: null, isComposite: false };
  }
  window._buildStashGhostCardNode = buildStashGhostCardNode;

  function createStashDragGhost(st, x, y, opts = {}) {
    const scale = (typeof pan === 'object' && Number.isFinite(pan.scale)) ? pan.scale : 1;
    const built = buildStashGhostCardNode(st.item);
    const cardNode = built.el;
    const worldW = built.width;
    const g = document.createElement('div');
    g.className = 'drag-ghost';
    const scaleWrap = document.createElement('div');
    scaleWrap.className = 'drag-ghost-scale';
    scaleWrap.style.transform = `scale(${scale})`;
    scaleWrap.appendChild(cardNode);
    g.appendChild(scaleWrap);

    const subCount = Array.isArray(st.item?.nodes) && st.item.nodes.length > 1 ? (st.item.nodes.length - 1) : 0;
    if (subCount > 0) {
      const badge = document.createElement('span');
      badge.className = 'drag-ghost-count';
      badge.textContent = `+${subCount}`;
      g.appendChild(badge);
    }
    if (st.scope === 'library' && !opts.filing) {
      const copyBadge = document.createElement('span');
      copyBadge.className = 'drag-ghost-copy-badge';
      copyBadge.setAttribute('aria-hidden', 'true');
      copyBadge.textContent = '+';
      g.appendChild(copyBadge);
    }

    // Measure actual rendered card size so drop placement & settle match canvas identically
    g.style.visibility = 'hidden';
    g.style.transform = 'translate3d(-9999px, -9999px, 0)';
    document.body.appendChild(g);
    const worldH = Math.max(44, built.isComposite ? (built.height || cardNode.offsetHeight || 120) : (cardNode.offsetHeight || built.height || 96));
    const screenW = worldW * scale;
    const screenH = worldH * scale;
    g.style.width = `${screenW.toFixed(1)}px`;
    g.style.height = `${screenH.toFixed(1)}px`;
    g.style.visibility = '';

    st.ghostW = screenW;
    st.ghostH = screenH;
    st.grabOffsetX = screenW / 2;
    st.grabOffsetY = Math.min(80 * scale, screenH / 2);
    st.lastX = x;
    st.lastY = y;
    st.lastMoveGhostX = x;
    st.tilt = 0;

    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const srcRect = st.sourceRect || (st.itemEl ? st.itemEl.getBoundingClientRect() : null);
    const targetX = x - st.grabOffsetX;
    const targetY = y - st.grabOffsetY;
    const targetScale = opts.filing ? 0.62 : 1.035;

    if (!reduced && srcRect && srcRect.width > 0 && !opts.filing) {
      // Unique Storage -> Canvas peel-out lift with continuous spring tracking (ZERO freeze!)
      const initCx = srcRect.left + srcRect.width / 2;
      const initCy = srcRect.top + srcRect.height / 2;
      st.curGhostX = initCx - screenW / 2;
      st.curGhostY = initCy - screenH / 2 - 6;
      st.curGhostScale = Math.max(0.56, Math.min(0.88, srcRect.width / Math.max(1, screenW)));
      st.targetGhostX = targetX;
      st.targetGhostY = targetY;
      st.targetGhostScale = targetScale;
      g.classList.add('is-lifting-from-stash');
      g.style.transform = `translate3d(${st.curGhostX.toFixed(1)}px, ${st.curGhostY.toFixed(1)}px, 0) scale(${st.curGhostScale.toFixed(3)}) rotate(0deg)`;
      startStashGhostSpring(st);
    } else {
      st.curGhostX = targetX;
      st.curGhostY = targetY;
      st.curGhostScale = targetScale;
      st.targetGhostX = targetX;
      st.targetGhostY = targetY;
      st.targetGhostScale = targetScale;
      g.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) scale(${targetScale.toFixed(3)}) rotate(0deg)`;
    }
    return g;
  }

  function stopStashGhostSpring(st) {
    if (st && st.springRaf) {
      cancelAnimationFrame(st.springRaf);
      st.springRaf = 0;
    }
  }

  function startStashGhostSpring(st) {
    stopStashGhostSpring(st);
    const tick = () => {
      if (!st || !st.ghost || !st.ghost.isConnected) {
        if (st) st.springRaf = 0;
        return;
      }
      const ease = 0.28;
      st.curGhostX += (st.targetGhostX - st.curGhostX) * ease;
      st.curGhostY += (st.targetGhostY - st.curGhostY) * ease;
      st.curGhostScale += (st.targetGhostScale - st.curGhostScale) * 0.24;
      st.ghost.style.transform = `translate3d(${st.curGhostX.toFixed(1)}px, ${st.curGhostY.toFixed(1)}px, 0) scale(${st.curGhostScale.toFixed(3)}) rotate(${(st.tilt || 0).toFixed(2)}deg)`;

      const settledPos = Math.abs(st.targetGhostX - st.curGhostX) < 0.8 && Math.abs(st.targetGhostY - st.curGhostY) < 0.8;
      const settledScale = Math.abs(st.targetGhostScale - st.curGhostScale) < 0.004;
      if (settledPos && settledScale) {
        st.curGhostX = st.targetGhostX;
        st.curGhostY = st.targetGhostY;
        st.curGhostScale = st.targetGhostScale;
        st.ghost.classList.remove('is-lifting-from-stash');
        st.ghost.style.transform = `translate3d(${st.curGhostX.toFixed(1)}px, ${st.curGhostY.toFixed(1)}px, 0) scale(${st.curGhostScale.toFixed(3)}) rotate(${(st.tilt || 0).toFixed(2)}deg)`;
        st.springRaf = 0;
        return;
      }
      st.springRaf = requestAnimationFrame(tick);
    };
    st.springRaf = requestAnimationFrame(tick);
  }

  function updateStashGhostTransform(st, clientX, clientY, opts = {}) {
    const g = st.ghost;
    if (!g) return;
    const dx = clientX - (st.lastMoveGhostX ?? clientX);
    st.lastMoveGhostX = clientX;
    // Exact same velocity-based tilt physics as canvas updateGhostTransform()
    const targetTilt = Math.max(-2.6, Math.min(2.6, dx * 0.24));
    st.tilt = (st.tilt || 0) * 0.72 + targetTilt * 0.28;
    const x = clientX - (st.grabOffsetX || 0);
    const y = clientY - (st.grabOffsetY || 0);
    const drawerRect = drawer ? drawer.getBoundingClientRect() : null;
    const overShelf = drawerRect ? clientX >= drawerRect.left - 8 : false;
    const nearEdge = drawerRect ? Math.abs(clientX - drawerRect.left) < 42 : false;
    drawer?.classList.toggle('is-edge-crossing', nearEdge);
    g.classList.toggle('is-over-stash-threshold', Boolean(opts.filing || overShelf));
    const liftScale = opts.filing ? 0.62 : (overShelf ? 0.76 : 1.035);
    st.targetGhostX = x;
    st.targetGhostY = y;
    st.targetGhostScale = liftScale;
    if (st.springRaf) return;
    st.curGhostX = x;
    st.curGhostY = y;
    st.curGhostScale = st.curGhostScale === undefined
      ? liftScale
      : (st.curGhostScale * 0.74 + liftScale * 0.26);
    g.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${st.curGhostScale.toFixed(3)}) rotate(${st.tilt.toFixed(2)}deg)`;
    if (Math.abs(st.targetGhostScale - st.curGhostScale) >= 0.005) {
      startStashGhostSpring(st);
    }
  }

  function flyStashItemToCanvas(item, srcRect, landedNodeId) {
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !srcRect || srcRect.width <= 0 || !landedNodeId) return;
    const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(landedNodeId) : landedNodeId;
    const landedEl = document.querySelector(`#nodes .node[data-id="${safeId}"]`);
    if (!landedEl) return;

    const targetRect = landedEl.getBoundingClientRect();
    const dummyState = { item, sourceRect: srcRect, itemEl: null };
    const ghost = createStashDragGhost(dummyState, srcRect.left + srcRect.width / 2, srcRect.top + srcRect.height / 2, { filing: true });
    stopStashGhostSpring(dummyState);

    const startScale = Math.max(0.45, Math.min(0.86, srcRect.width / Math.max(1, dummyState.ghostW || targetRect.width || 200)));
    const startX = (srcRect.left + srcRect.width / 2) - (dummyState.ghostW || targetRect.width) / 2;
    const startY = (srcRect.top + srcRect.height / 2) - (dummyState.ghostH || targetRect.height) / 2 - 4;

    landedEl.style.transition = 'none';
    landedEl.style.opacity = '0';
    ghost.classList.remove('is-lifting-from-stash', 'is-over-stash-threshold');
    ghost.style.transform = `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) scale(${startScale.toFixed(3)}) rotate(2deg)`;
    void ghost.offsetWidth;
    ghost.classList.add('is-flying-to-canvas');
    ghost.style.transform = `translate3d(${targetRect.left.toFixed(1)}px, ${targetRect.top.toFixed(1)}px, 0) scale(1) rotate(0deg)`;

    let handedOff = false;
    const finish = () => {
      if (handedOff) return;
      handedOff = true;
      if (landedEl.isConnected) {
        landedEl.style.opacity = '';
        void landedEl.offsetHeight;
        landedEl.classList.add('just-settled');
        setTimeout(() => landedEl.classList.remove('just-settled'), 320);
      }
      ghost.remove();
      requestAnimationFrame(() => {
        if (landedEl.isConnected) landedEl.style.transition = '';
      });
    };
    ghost.addEventListener('transitionend', ev => {
      if (ev.target === ghost && ev.propertyName === 'transform') finish();
    });
    setTimeout(finish, 380);
  }

  function settleStashGhostToCanvas(ghost, landedNodeId) {
    drawer?.classList.remove('is-edge-crossing');
    if (!ghost) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !landedNodeId) {
      ghost.remove();
      return;
    }
    const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(landedNodeId) : landedNodeId;
    const landedEl = document.querySelector(`#nodes .node[data-id="${safeId}"]`);
    if (!landedEl) {
      ghost.remove();
      return;
    }
    const rect = landedEl.getBoundingClientRect();
    landedEl.style.transition = 'none';
    landedEl.style.opacity = '0';
    ghost.classList.remove('is-lifting-from-stash', 'is-media-insert-ghost', 'is-over-stash-threshold', 'is-flying-to-canvas');
    ghost.classList.add('settling');
    void ghost.offsetWidth;
    ghost.style.transform = `translate3d(${rect.left.toFixed(1)}px, ${rect.top.toFixed(1)}px, 0) scale(1) rotate(0deg)`;

    let handedOff = false;
    const finishHandoff = () => {
      if (handedOff) return;
      handedOff = true;
      if (landedEl.isConnected) {
        landedEl.style.opacity = '';
        void landedEl.offsetHeight;
        landedEl.classList.add('just-settled');
        setTimeout(() => landedEl.classList.remove('just-settled'), 320);
      }
      ghost.remove();
      requestAnimationFrame(() => {
        if (landedEl.isConnected) landedEl.style.transition = '';
      });
    };
    ghost.addEventListener('transitionend', ev => {
      if (ev.target === ghost && ev.propertyName === 'transform') finishHandoff();
    });
    setTimeout(finishHandoff, 225);
  }

  function settleStashGhostBackToSlot(ghost, sourceEl) {
    drawer?.classList.remove('is-edge-crossing');
    if (!ghost) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !sourceEl || !sourceEl.isConnected) {
      sourceEl?.classList.remove('is-stash-lifted', 'is-library-copy-source');
      ghost.remove();
      return;
    }
    const sr = sourceEl.getBoundingClientRect();
    const gr = ghost.getBoundingClientRect();
    const targetX = (sr.left + sr.width / 2) - (gr.width || 180) / 2;
    const targetY = (sr.top + sr.height / 2) - (gr.height || 80) / 2;
    ghost.classList.remove('is-lifting-from-stash', 'is-media-insert-ghost', 'is-over-stash-threshold', 'is-flying-to-canvas');
    ghost.classList.add('is-settling-to-stash');
    void ghost.offsetWidth;
    ghost.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) scale(0.42) rotate(0deg)`;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      sourceEl.classList.remove('is-stash-lifted', 'is-library-copy-source');
      ghost.remove();
    };
    ghost.addEventListener('transitionend', ev => {
      if (ev.target === ghost && ev.propertyName === 'transform') finish();
    });
    setTimeout(finish, 330);
  }
  window._settleStashGhostBackToSlot = settleStashGhostBackToSlot;

  function findDropFolderInsideDrawer(clientX, clientY, sourceItemId, sourceScope = curScope()) {
    const sourceItem = sourceItemId
      ? (curItems(sourceScope).find(it => it && it.id === sourceItemId)
        || (stashItems || []).find(it => it && it.id === sourceItemId)
        || (typeof mediaLibraryItems !== 'undefined' && Array.isArray(mediaLibraryItems) ? mediaLibraryItems.find(it => it && it.id === sourceItemId) : null))
      : null;
    const targetScope = curScope();
    const candidates = Array.from(drawer.querySelectorAll('[data-folder-drop-id]'));
    let best = null;
    let bestArea = Infinity;
    for (const el of candidates) {
      if (el.dataset.stashId === sourceItemId) continue;
      const fid = el.dataset.folderDropId;
      if (!fid || fid === '__root__') continue;
      if (sourceItem && typeof isFolderCompatibleWithKind === 'function' && !isFolderCompatibleWithKind(fid, sourceItem.kind, sourceItem.meta?.mediaType || sourceItem.meta?.subType || null, targetScope)) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        // Don't highlight the open cabinet box container itself when dragging cards inside it
        if (el.classList.contains('stash-cab-drawer') && el.classList.contains('is-open')) continue;
        const area = r.width * r.height;
        if (area < bestArea) {
          bestArea = area;
          best = { el, folderId: fid };
        }
      }
    }
    return best;
  }

  function findReorderTarget(clientX, clientY, sourceId, style) {
    const sel = style === 'tactile' ? '.stash-sift-card'
      : (style === 'birdseye' ? '.stash-flat-card'
        : (style === 'cabinet' ? '.stash-cab-card' : '.stash-min-row'));
    const els = Array.from(body.querySelectorAll(sel));
    if (els.length <= 1) return null;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (el.dataset.stashId === sourceId) continue;
      const r = el.getBoundingClientRect();
      if (style === 'birdseye') {
        if (clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 6 && clientY <= r.bottom + 6) {
          return { el, idx: i, stashId: el.dataset.stashId, pos: clientX <= (r.left + r.width / 2) ? 'before' : 'after' };
        }
      } else if (style === 'tactile') {
        const ear = el.querySelector('.stash-sift-ear');
        const top = ear ? ear.getBoundingClientRect().top : r.top;
        if (clientY >= top - 8 && clientY <= r.bottom + 8) {
          return { el, idx: i, stashId: el.dataset.stashId, pos: clientY <= (top + (r.bottom - top) * 0.45) ? 'before' : 'after' };
        }
      } else if (clientY >= r.top - 4 && clientY <= r.bottom + 4) {
        return { el, idx: i, stashId: el.dataset.stashId, pos: clientY <= (r.top + r.height / 2) ? 'before' : 'after' };
      }
    }
    return null;
  }

  // Minimalist Live Reorder Preview Engine (1D List + 2D Grid: floating lifted item + spring-displaced siblings + recessed drop slot)
  function startMinimalReorderSession(st, clientX, clientY) {
    if (st.minReorder) return st.minReorder;
    const isFolder = Boolean(st.isFolderDrag);
    const listSel = isFolder ? '.stash-min-folders' : '.stash-min-list';
    const rowSel = isFolder ? '.stash-min-folder-row' : '.stash-min-row';
    const container = st.itemEl?.closest(listSel);
    if (!container) return null;
    const els = Array.from(container.querySelectorAll(`:scope > ${rowSel}`));
    const fromIdx = els.indexOf(st.itemEl);
    if (fromIdx < 0) return null;

    const rects = els.map(el => el.getBoundingClientRect());
    const dragRect = rects[fromIdx];
    const isMultiCol = rects.length > 1 && rects.some((r, i) => i > 0 && Math.abs(r.left - rects[0].left) > 12);
    const gap = (!isMultiCol && els.length > 1)
      ? Math.max(0, Math.round(rects[1].top - rects[0].bottom))
      : (isFolder ? 3 : 10);
    const dragSpan = dragRect.height + gap;

    const ghost = st.itemEl.cloneNode(true);
    ghost.removeAttribute('data-stash-id');
    ghost.removeAttribute('data-open-folder');
    ghost.removeAttribute('data-folder-drop-id');
    ghost.querySelectorAll('.stash-row-actions').forEach(el => el.remove());
    ghost.classList.remove('is-reordering', 'is-min-reorder-slot', 'is-min-reorder-shifted', 'is-stash-lifted');
    ghost.classList.add('stash-min-reorder-ghost');
    ghost.style.width = `${dragRect.width.toFixed(1)}px`;
    ghost.style.height = `${dragRect.height.toFixed(1)}px`;
    ghost.style.left = '0px';
    ghost.style.top = '0px';
    const grabX = Math.max(10, Math.min(dragRect.width - 10, clientX - dragRect.left));
    const grabY = Math.max(8, Math.min(dragRect.height - 8, clientY - dragRect.top));
    const initX = clientX - grabX;
    const initY = clientY - grabY;
    ghost.style.transform = `translate3d(${initX.toFixed(1)}px, ${initY.toFixed(1)}px, 0) scale(1) rotate(0deg)`;
    document.body.appendChild(ghost);
    void ghost.offsetWidth;
    ghost.classList.add('is-lifted');

    container.classList.add('is-min-reordering-list');
    st.itemEl.classList.add('is-min-reorder-slot');
    els.forEach((el, i) => {
      if (i !== fromIdx) el.classList.add('is-min-reorder-shifted');
    });

    st.minReorder = {
      isFolder,
      isMultiCol,
      container,
      els,
      rects,
      fromIdx,
      targetIdx: fromIdx,
      dragRect,
      dragSpan,
      slotShiftX: 0,
      slotShiftY: 0,
      grabX,
      grabY,
      startScrollTop: body.scrollTop,
      lastX: clientX,
      tilt: 0,
      ghost
    };
    return st.minReorder;
  }

  function updateMinimalReorderPreview(st, clientX, clientY) {
    const mr = st.minReorder || startMinimalReorderSession(st, clientX, clientY);
    if (!mr) return;
    const scrollDelta = body.scrollTop - mr.startScrollTop;
    const dx = clientX - mr.lastX;
    mr.lastX = clientX;
    const targetTilt = Math.max(-2.0, Math.min(2.0, dx * 0.14));
    mr.tilt = mr.tilt * 0.72 + targetTilt * 0.28;

    const rawX = clientX - mr.grabX;
    const gy = clientY - mr.grabY;
    const gx = mr.isMultiCol
      ? rawX
      : (mr.dragRect.left + Math.max(-14, Math.min(14, (rawX - mr.dragRect.left) * 0.26)));
    mr.ghost.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) scale(1.028) rotate(${mr.tilt.toFixed(2)}deg)`;

    let targetIdx = mr.fromIdx;
    if (mr.isMultiCol) {
      // 2D Grid: pick nearest resting cell center to the dragged tile center
      const draggedCx = gx + mr.dragRect.width / 2;
      const draggedCy = gy + mr.dragRect.height / 2;
      let bestDist = Infinity;
      for (let i = 0; i < mr.els.length; i++) {
        const r = mr.rects[i];
        const cx = r.left + r.width / 2;
        const cy = (r.top - scrollDelta) + r.height / 2;
        const d = Math.hypot(draggedCx - cx, draggedCy - cy);
        if (d < bestDist) {
          bestDist = d;
          targetIdx = i;
        }
      }
      mr.targetIdx = targetIdx;
      const slotShiftX = mr.rects[targetIdx].left - mr.rects[mr.fromIdx].left;
      const slotShiftY = mr.rects[targetIdx].top - mr.rects[mr.fromIdx].top;
      mr.slotShiftX = slotShiftX;
      mr.slotShiftY = slotShiftY;

      mr.els.forEach((el, i) => {
        let sx = 0;
        let sy = 0;
        if (i === mr.fromIdx) {
          sx = slotShiftX;
          sy = slotShiftY;
        } else if (targetIdx > mr.fromIdx && i > mr.fromIdx && i <= targetIdx) {
          sx = mr.rects[i - 1].left - mr.rects[i].left;
          sy = mr.rects[i - 1].top - mr.rects[i].top;
        } else if (targetIdx < mr.fromIdx && i >= targetIdx && i < mr.fromIdx) {
          sx = mr.rects[i + 1].left - mr.rects[i].left;
          sy = mr.rects[i + 1].top - mr.rects[i].top;
        }
        el.style.setProperty('--reorder-shift-x', `${sx.toFixed(1)}px`);
        el.style.setProperty('--reorder-shift-y', `${sy.toFixed(1)}px`);
      });
      return;
    }

    // 1D List: oscillation-free vertical slot index from resting sibling centers
    const draggedCenterY = gy + mr.dragRect.height / 2;
    targetIdx = 0;
    for (let i = 0; i < mr.els.length; i++) {
      if (i === mr.fromIdx) continue;
      const midY = (mr.rects[i].top - scrollDelta) + mr.rects[i].height / 2;
      if (draggedCenterY > midY) targetIdx++;
    }
    targetIdx = Math.max(0, Math.min(mr.els.length - 1, targetIdx));
    mr.targetIdx = targetIdx;

    let slotShiftY = 0;
    if (targetIdx > mr.fromIdx) {
      slotShiftY = mr.rects[targetIdx].bottom - mr.rects[mr.fromIdx].bottom;
    } else if (targetIdx < mr.fromIdx) {
      slotShiftY = mr.rects[targetIdx].top - mr.rects[mr.fromIdx].top;
    }
    mr.slotShiftX = 0;
    mr.slotShiftY = slotShiftY;

    mr.els.forEach((el, i) => {
      let sy = 0;
      if (i === mr.fromIdx) {
        sy = slotShiftY;
      } else if (targetIdx > mr.fromIdx && i > mr.fromIdx && i <= targetIdx) {
        sy = -mr.dragSpan;
      } else if (targetIdx < mr.fromIdx && i >= targetIdx && i < mr.fromIdx) {
        sy = mr.dragSpan;
      }
      el.style.setProperty('--reorder-shift-x', '0px');
      el.style.setProperty('--reorder-shift-y', `${sy.toFixed(1)}px`);
    });
  }

  function teardownMinimalReorderSession(st, opts = {}) {
    const mr = st?.minReorder;
    if (!mr) return;
    st.minReorder = null;
    const { settle = false, onSettled = null } = opts;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollDelta = body.scrollTop - mr.startScrollTop;

    const cleanupVisuals = () => {
      mr.container?.classList.remove('is-min-reordering-list');
      mr.els.forEach(el => {
        el.classList.remove('is-min-reorder-slot', 'is-min-reorder-shifted');
        el.style.removeProperty('--reorder-shift');
        el.style.removeProperty('--reorder-shift-x');
        el.style.removeProperty('--reorder-shift-y');
      });
    };

    if (!settle || reduced || !mr.ghost || !mr.ghost.isConnected) {
      mr.ghost?.remove();
      cleanupVisuals();
      if (typeof onSettled === 'function') onSettled();
      return;
    }

    const landX = mr.dragRect.left + (mr.slotShiftX || 0);
    const landY = (mr.rects[mr.fromIdx].top - scrollDelta) + (mr.slotShiftY || 0);
    mr.ghost.classList.add('is-settling');
    void mr.ghost.offsetWidth;
    mr.ghost.style.transform = `translate3d(${landX.toFixed(1)}px, ${landY.toFixed(1)}px, 0) scale(1) rotate(0deg)`;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      mr.ghost?.remove();
      cleanupVisuals();
      if (typeof onSettled === 'function') onSettled();
    };
    mr.ghost.addEventListener('transitionend', ev => {
      if (ev.target === mr.ghost && ev.propertyName === 'transform') finish();
    });
    setTimeout(finish, 185);
  }

  function markDrawerSourceLifted(el, scope) {
    if (!el) return;
    el.classList.add(scope === 'library' ? 'is-library-copy-source' : 'is-stash-lifted');
  }
  function clearDrawerSourceLifted(el) {
    el?.classList.remove('is-stash-lifted', 'is-library-copy-source');
  }

  body.addEventListener('pointerdown', e => {
    if (e.button === 0) {
      const seekHit = e.target.closest('.stash-min-card-stage [data-audio-seek], .stash-min-card-stage .card-audio-seek, [data-stash-audio-scrub]');
      if (seekHit) {
        const cardEl = seekHit.closest('[data-stash-id]');
        const sid = seekHit.dataset.stashAudioScrub || cardEl?.dataset.stashId;
        if (sid) {
          e.preventDefault();
          e.stopPropagation();
          const isNative = !seekHit.hasAttribute('data-stash-audio-scrub');
          seekHit.classList.add('is-scrubbing');
          drawerAudioScrubDrag = {
            seekEl: seekHit,
            cardEl,
            itemId: sid,
            scope: curScope(),
            pointerId: e.pointerId,
            ratio: 0,
            isNative
          };
          applyDrawerAudioScrubFromClientX(drawerAudioScrubDrag, e.clientX, false);
          return;
        }
      }
    }
    if (e.button !== 0 || e.target.closest('[data-stash-act]') || e.target.closest('[data-folder-act]') || e.target.closest('[data-stash-audio-scrub], [data-audio-act="play"], [data-audio-seek], .card-audio-seek, .stash-inline-video-stage, .stash-media-play-btn, video, iframe, audio') || e.target.closest('input, textarea, button, [contenteditable="true"]')) return;
    const style = resolveDrawerStyle();
    const scope = curScope();
    const isSiftingMode = style === 'tactile' && (Boolean(activeFolderId) || Boolean(searchQuery.trim()));
    const itemEl = e.target.closest('[data-stash-id]');
    if (!itemEl) {
      // Allow direct drag-to-reorder on Minimalist custom subfolder rows (system category/media folders stay canonical)
      if (style === 'minimal') {
        const folderRowEl = e.target.closest('.stash-min-folder-row[data-open-folder]:not(.is-system-folder)');
        if (folderRowEl) {
          const fid = folderRowEl.dataset.openFolder;
          const folderList = folderRowEl.closest('.stash-min-folders');
          const siblingFolders = folderList ? folderList.querySelectorAll(':scope > .stash-min-folder-row:not(.is-system-folder)') : [];
          if (fid && siblingFolders.length > 1) {
            if (e.pointerType !== 'touch') e.preventDefault();
            dragOutState = {
              stageOnly: false,
              isFolderDrag: true,
              scope,
              folderId: fid,
              item: null,
              itemEl: folderRowEl,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              lastX: e.clientX,
              lastY: e.clientY,
              active: false,
              mode: 'pending',
              ghost: null,
              minReorder: null
            };
            return;
          }
        }
      }
      if (isSiftingMode && activeSiftItems().length > 1 && e.target.closest('.stash-sift-well')) {
        if (e.pointerType !== 'touch') e.preventDefault();
        dragOutState = {
          stageOnly: true,
          scope,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          scrubAnchorY: e.clientY,
          active: false,
          mode: 'sift',
          item: null
        };
      }
      return;
    }
    const sid = itemEl.dataset.stashId;
    const item = curItems(scope).find(it => it && it.id === sid);
    if (!item) return;
    if (e.pointerType !== 'touch') e.preventDefault();
    const sList = activeSiftItems();
    const startIdx = sList.findIndex(it => it && it.id === sid);
    const startedOnEar = Boolean(e.target.closest('.stash-sift-ear'));
    dragOutState = {
      stageOnly: false,
      isFolderDrag: false,
      scope,
      stashId: sid,
      item,
      itemEl,
      startIdx,
      startedOnEar,
      isFrontCard: isSiftingMode && startIdx === activeSiftIdx,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      scrubAnchorY: e.clientY,
      active: false,
      mode: 'pending',
      ghost: null,
      minReorder: null,
      hoverCell: null,
      folderDrop: null,
      reorderTarget: null
    };
  });

  window.addEventListener('pointermove', e => {
    if (drawerAudioScrubDrag && e.pointerId === drawerAudioScrubDrag.pointerId) {
      e.preventDefault();
      applyDrawerAudioScrubFromClientX(drawerAudioScrubDrag, e.clientX, false);
      return;
    }
    if (!dragOutState || e.pointerId !== dragOutState.pointerId) return;
    const st = dragOutState;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    const style = resolveDrawerStyle();
    const isSiftingMode = style === 'tactile' && (Boolean(activeFolderId) || Boolean(searchQuery.trim()));
    const drawerRect = drawer.getBoundingClientRect();
    const outsideDrawer = e.clientX < drawerRect.left - 8;

    if (!st.active) {
      if (dist < 6) return;
      st.active = true;
      suppressNextClick = false;
      hoveredSiftIdx = -1;
      window.getSelection?.()?.removeAllRanges?.();
      if (drawerVideoPreview && !st.stageOnly && !st.isFolderDrag && drawerVideoPreview.itemId === st.stashId) {
        drawerVideoPreview = null;
      }
      if (st.stageOnly) {
        st.mode = 'sift';
      } else if (st.isFolderDrag) {
        st.mode = 'folder-reorder';
      } else if (outsideDrawer) {
        st.mode = 'canvas';
      } else if (isSiftingMode && st.isFrontCard && !st.startedOnEar) {
        st.mode = 'sift';
      } else {
        st.mode = 'reorder';
      }
    }

    if (!st.stageOnly && !st.isFolderDrag && st.item) {
      updateDrawerTabDragDwell(e.clientX, e.clientY, {
        itemKind: st.item.kind,
        mediaType: st.item.meta?.mediaType || st.item.meta?.subType || null
      });
    }

    // Minimalist folder drag-and-drop live reordering
    if (st.mode === 'folder-reorder') {
      document.body.classList.add('ls-cursor-grabbing');
      updateMinimalReorderPreview(st, e.clientX, e.clientY);
      return;
    }

    if (!st.stageOnly && outsideDrawer && st.mode !== 'canvas') {
      teardownMinimalReorderSession(st, { settle: false });
      clearReorderIndicators();
      clearStashFolderDropHighlights();
      siftDragOffsetY = 0;
      st.reorderTarget = null;
      st.folderDrop = null;
      st.mode = 'canvas';
      if (isSiftingMode) {
        const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
        applySiftTransforms(cards, cards.length);
      }
    } else if (!st.stageOnly && !outsideDrawer && st.mode === 'canvas' && dist > 12) {
      const fDropBack = findDropFolderInsideDrawer(e.clientX, e.clientY, st.stashId, st.scope);
      clearTableCellDropTargets();
      st.hoverCell = null;
      st.ghost?.classList.remove('is-media-insert-ghost');
      const isDifferentDest = Boolean(fDropBack && (st.scope !== curScope() || fDropBack.folderId !== getItemFolderId(st.item, st.scope)));
      if (isDifferentDest) {
        // Keep the living ghost seamlessly transitioning into filing mode!
        st.mode = 'reorder';
      } else {
        stopStashGhostSpring(st);
        if (st.ghost) {
          const returning = st.ghost;
          st.ghost = null;
          settleStashGhostBackToSlot(returning, st.itemEl);
        } else {
          clearDrawerSourceLifted(st.itemEl);
        }
        drawer?.classList.remove('is-edge-crossing');
        st.mode = (isSiftingMode && st.isFrontCard && !st.startedOnEar) ? 'sift' : 'reorder';
      }
    }

    if (st.mode === 'canvas') {
      const inFocusStage = typeof window.isStashFocusActive === 'function' && window.isStashFocusActive();
      // Hand off directly to the unified native canvas/page freeform drag engine so Shelf/Library -> Canvas/Page
      // behaves 100% identically to Toolbar & Canvas/Page drag-and-drop (live FLIP reflow, columns, containers, cards, tables)
      if (!inFocusStage && outsideDrawer && isFreeformMode() && typeof beginStashNativeCanvasDrag === 'function') {
        stopStashGhostSpring(st);
        clearDrawerTabDragDwell();
        if (st.ghost) {
          st.ghost.remove();
          st.ghost = null;
        }
        clearTableCellDropTargets();
        clearStashFolderDropHighlights();
        drawer?.classList.remove('is-edge-crossing');
        markDrawerSourceLifted(st.itemEl, st.scope);
        dragOutState = null;
        if (beginStashNativeCanvasDrag(st, e)) {
          return;
        }
      }
      if (!st.ghost) {
        st.sourceRect = st.itemEl ? st.itemEl.getBoundingClientRect() : null;
        markDrawerSourceLifted(st.itemEl, st.scope);
        st.ghost = createStashDragGhost(st, e.clientX, e.clientY);
      } else {
        updateStashGhostTransform(st, e.clientX, e.clientY);
      }
      document.body.classList.add('ls-cursor-grabbing');
      if (inFocusStage && outsideDrawer) {
        const focusMeta = typeof window.getStashFocusMeta === 'function' ? window.getStashFocusMeta() : null;
        document.body.classList.toggle('is-focus-replace-hover', Boolean(focusMeta && st.stashId !== focusMeta.stashId));
      } else {
        document.body.classList.remove('is-focus-replace-hover');
      }
      const hitCell = (!inFocusStage && outsideDrawer && st.item.kind === 'media' && typeof hitTableCellAtClient === 'function')
        ? hitTableCellAtClient(e.clientX, e.clientY, null)
        : null;
      if (st.hoverCell && st.hoverCell !== hitCell) st.hoverCell.classList.remove('is-cell-drop-target');
      st.hoverCell = hitCell;
      if (hitCell) {
        hitCell.classList.add('is-cell-drop-target');
        st.ghost?.classList.add('is-media-insert-ghost');
      } else {
        st.ghost?.classList.remove('is-media-insert-ghost');
      }
      return;
    }

    if (st.mode === 'sift' && isSiftingMode) {
      const items = activeSiftItems();
      const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
      const well = body.querySelector('.stash-sift-well');
      if (well) well.classList.add('is-sifting');
      document.body.classList.add('ls-cursor-grabbing');
      const deltaFromAnchor = e.clientY - st.scrubAnchorY;
      const stepPx = 46;
      if (items.length > 1 && Math.abs(deltaFromAnchor) >= stepPx) {
        const steps = deltaFromAnchor > 0 ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(items.length - 1, activeSiftIdx + steps));
        if (nextIdx !== activeSiftIdx) {
          activeSiftIdx = nextIdx;
          st.scrubAnchorY += steps * stepPx;
        }
      }
      siftDragOffsetY = Math.max(-36, Math.min(36, e.clientY - st.scrubAnchorY));
      cards.forEach(c => c.classList.toggle('is-drag-live', Number(c.dataset.siftIdx) === activeSiftIdx));
      applySiftTransforms(cards, items.length);
      return;
    }

    if (st.mode === 'reorder') {
      document.body.classList.add('ls-cursor-grabbing');
      clearStashFolderDropHighlights();
      const fDrop = findDropFolderInsideDrawer(e.clientX, e.clientY, st.stashId, st.scope);
      st.folderDrop = fDrop;
      const canFileHere = Boolean(fDrop && (st.scope !== curScope() || fDrop.folderId !== getItemFolderId(st.item, st.scope)));
      if (canFileHere) {
        teardownMinimalReorderSession(st, { settle: false });
        clearReorderIndicators();
        fDrop.el.classList.add('is-folder-drop-target');
        st.reorderTarget = null;
        if (!st.ghost) {
          st.sourceRect = st.itemEl ? st.itemEl.getBoundingClientRect() : null;
          markDrawerSourceLifted(st.itemEl, st.scope);
          st.ghost = createStashDragGhost(st, e.clientX, e.clientY, { filing: true });
        } else {
          updateStashGhostTransform(st, e.clientX, e.clientY, { filing: true });
        }
        return;
      }
      if (st.scope !== curScope()) {
        // Cross-scope tab switched while holding item: keep floating ghost until dropped on a folder or tab body
        teardownMinimalReorderSession(st, { settle: false });
        clearReorderIndicators();
        if (!st.ghost) {
          st.sourceRect = st.itemEl ? st.itemEl.getBoundingClientRect() : null;
          markDrawerSourceLifted(st.itemEl, st.scope);
          st.ghost = createStashDragGhost(st, e.clientX, e.clientY, { filing: true });
        } else {
          updateStashGhostTransform(st, e.clientX, e.clientY, { filing: true });
        }
        return;
      }
      if (st.ghost) {
        stopStashGhostSpring(st);
        const returning = st.ghost;
        st.ghost = null;
        settleStashGhostBackToSlot(returning, st.itemEl);
      }

      // Minimalist mode: live floating row + spring-displaced sibling slots
      if (style === 'minimal' && st.itemEl && st.itemEl.classList.contains('stash-min-row')) {
        clearDrawerSourceLifted(st.itemEl);
        updateMinimalReorderPreview(st, e.clientX, e.clientY);
        st.reorderTarget = null;
        return;
      }

      clearReorderIndicators();
      if (st.itemEl) {
        clearDrawerSourceLifted(st.itemEl);
        st.itemEl.classList.add('is-reordering');
        if (isSiftingMode) {
          const well = body.querySelector('.stash-sift-well');
          const topBase = well ? well.getBoundingClientRect().top : body.getBoundingClientRect().top;
          st.itemEl.style.setProperty('--sift-y', `${Math.round(Math.max(8, Math.min(320, e.clientY - topBase - 24)))}px`);
          st.itemEl.style.setProperty('--sift-rx', '0deg');
          st.itemEl.style.setProperty('--sift-rot', '0deg');
          st.itemEl.style.setProperty('--sift-scale', '1.01');
        }
      }
      const target = findReorderTarget(e.clientX, e.clientY, st.stashId, style);
      st.reorderTarget = target;
      if (target && target.el) {
        target.el.classList.add(target.pos === 'before' ? 'is-reorder-before' : 'is-reorder-after');
      }
    }
  });

  const endDragOut = (e, cancel = false) => {
    if (!dragOutState) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragOutState.pointerId) return;
    const st = dragOutState;
    dragOutState = null;
    stopStashGhostSpring(st);
    clearDrawerTabDragDwell();
    drawer?.classList.remove('is-edge-crossing');
    document.body.classList.remove('ls-cursor-grabbing', 'is-focus-replace-hover');
    const activeGhost = st.ghost;
    st.ghost = null;
    clearTableCellDropTargets();
    clearStashFolderDropHighlights();
    siftDragOffsetY = 0;

    const style = resolveDrawerStyle();
    const isSiftingMode = style === 'tactile' && (Boolean(activeFolderId) || Boolean(searchQuery.trim()));
    if (cancel || !st.active) {
      teardownMinimalReorderSession(st, { settle: false });
      clearReorderIndicators();
      if (activeGhost) settleStashGhostBackToSlot(activeGhost, st.itemEl);
      else clearDrawerSourceLifted(st.itemEl);
      if (isSiftingMode) {
        const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
        applySiftTransforms(cards, cards.length);
      }
      return;
    }

    suppressNextClick = true;
    setTimeout(() => { suppressNextClick = false; }, 140);

    // Commit Minimalist folder drag-reordering with magnetic settle
    if (st.mode === 'folder-reorder') {
      const mr = st.minReorder;
      const fromIdx = mr ? mr.fromIdx : -1;
      const targetIdx = mr ? mr.targetIdx : -1;
      const anchorId = (mr && targetIdx !== fromIdx && targetIdx >= 0 && targetIdx < mr.els.length)
        ? mr.els[targetIdx]?.dataset?.openFolder
        : null;
      const movingDown = targetIdx > fromIdx;
      const dragScope = st.scope || curScope();
      teardownMinimalReorderSession(st, {
        settle: true,
        onSettled: () => {
          const flist = curFolders(dragScope);
          if (anchorId && typeof moveStashFolderOrder === 'function') {
            const fullAnchorIdx = flist.findIndex(f => f && f.id === anchorId);
            const fullFromIdx = flist.findIndex(f => f && f.id === st.folderId);
            if (fullAnchorIdx >= 0 && fullFromIdx >= 0) {
              let insertIdx = movingDown ? fullAnchorIdx + 1 : fullAnchorIdx;
              if (fullFromIdx < insertIdx) insertIdx -= 1;
              insertIdx = Math.max(0, Math.min(flist.length - 1, insertIdx));
              if (insertIdx !== fullFromIdx) {
                moveStashFolderOrder(st.folderId, insertIdx, { scope: dragScope });
                renderStashDrawer();
                return;
              }
            }
          }
          renderStashDrawer();
        }
      });
      return;
    }

    if (st.mode === 'sift') {
      teardownMinimalReorderSession(st, { settle: false });
      clearReorderIndicators();
      if (activeGhost) activeGhost.remove();
      clearDrawerSourceLifted(st.itemEl);
      if (isSiftingMode) {
        const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
        applySiftTransforms(cards, cards.length);
      }
      return;
    }

    if (st.mode === 'reorder') {
      const targetScope = curScope();
      const sourceScope = st.scope || 'shelf';
      if (sourceScope !== targetScope && typeof copyDrawerItemBetweenScopes === 'function') {
        teardownMinimalReorderSession(st, { settle: false });
        clearReorderIndicators();
        clearDrawerSourceLifted(st.itemEl);
        const destFolderId = st.folderDrop?.folderId || activeFolderId || null;
        let duplicateExisting = null;
        const copied = copyDrawerItemBetweenScopes(st.stashId, sourceScope, targetScope, {
          folderId: destFolderId,
          onDuplicate: ex => { duplicateExisting = ex; }
        });
        if (copied) {
          toast(targetScope === 'library'
            ? `Saved "${copied.title}" to Library`
            : `Copied "${copied.title}" to Shelf`);
          if (activeGhost) settleGhostToStash(activeGhost, copied.folderId, copied.id);
          else triggerStashReceivePulse(copied.folderId, copied.id);
        } else if (duplicateExisting) {
          toast('Already in Library');
          if (activeGhost) settleGhostToStash(activeGhost, duplicateExisting.folderId, duplicateExisting.id);
          else triggerStashReceivePulse(duplicateExisting.folderId, duplicateExisting.id);
        } else {
          if (activeGhost) activeGhost.remove();
          if (targetScope === 'library') toast('Media only in Library');
        }
        return;
      }
      if (st.folderDrop && st.folderDrop.folderId && typeof moveStashItemToFolder === 'function') {
        teardownMinimalReorderSession(st, { settle: false });
        clearReorderIndicators();
        const destFolder = getStashFolder(st.folderDrop.folderId, sourceScope);
        if (moveStashItemToFolder(st.stashId, st.folderDrop.folderId, { scope: sourceScope })) {
          toast(`Moved "${st.item.title}" to "${destFolder?.name || 'folder'}"`);
          if (activeGhost) settleGhostToStash(activeGhost, st.folderDrop.folderId, null);
          else triggerStashReceivePulse(st.folderDrop.folderId, null);
          return;
        }
      }
      if (st.minReorder) {
        const mr = st.minReorder;
        const fromIdx = mr.fromIdx;
        const targetIdx = mr.targetIdx;
        const anchorId = (targetIdx !== fromIdx && targetIdx >= 0 && targetIdx < mr.els.length)
          ? mr.els[targetIdx]?.dataset?.stashId
          : null;
        const movingDown = targetIdx > fromIdx;
        teardownMinimalReorderSession(st, {
          settle: true,
          onSettled: () => {
            const list = curItems(sourceScope);
            if (anchorId && typeof moveStashItemOrder === 'function') {
              const fullAnchorIdx = list.findIndex(it => it && it.id === anchorId);
              const fullFromIdx = list.findIndex(it => it && it.id === st.stashId);
              if (fullAnchorIdx >= 0 && fullFromIdx >= 0) {
                let insertIdx = movingDown ? fullAnchorIdx + 1 : fullAnchorIdx;
                if (fullFromIdx < insertIdx) insertIdx -= 1;
                insertIdx = Math.max(0, Math.min(list.length - 1, insertIdx));
                if (insertIdx !== fullFromIdx) {
                  moveStashItemOrder(st.stashId, insertIdx, { scope: sourceScope });
                }
              }
            }
            renderStashDrawer();
          }
        });
        return;
      }
      clearReorderIndicators();
      if (activeGhost) settleStashGhostBackToSlot(activeGhost, st.itemEl);
      else clearDrawerSourceLifted(st.itemEl);
      if (st.reorderTarget && st.reorderTarget.stashId && typeof moveStashItemOrder === 'function') {
        const list = curItems(sourceScope);
        const fullTargetIdx = list.findIndex(it => it && it.id === st.reorderTarget.stashId);
        const fullFromIdx = list.findIndex(it => it && it.id === st.stashId);
        if (fullTargetIdx >= 0 && fullFromIdx >= 0) {
          let insertIdx = st.reorderTarget.pos === 'after' ? fullTargetIdx + 1 : fullTargetIdx;
          if (fullFromIdx < insertIdx) insertIdx -= 1;
          insertIdx = Math.max(0, Math.min(list.length - 1, insertIdx));
          if (insertIdx !== fullFromIdx) {
            moveStashItemOrder(st.stashId, insertIdx, { scope: sourceScope });
            const updatedItems = activeSiftItems();
            const landedIdx = updatedItems.findIndex(it => it && it.id === st.stashId);
            if (landedIdx >= 0) activeSiftIdx = landedIdx;
            renderStashDrawer();
            return;
          }
        }
      }
      renderStashDrawer();
      return;
    }

    teardownMinimalReorderSession(st, { settle: false });
    clearReorderIndicators();

    const drawerRect = drawer.getBoundingClientRect();
    if (st.lastX >= drawerRect.left || st.stageOnly) {
      if (activeGhost) settleStashGhostBackToSlot(activeGhost, st.itemEl);
      else clearDrawerSourceLifted(st.itemEl);
      if (isSiftingMode) {
        const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
        applySiftTransforms(cards, cards.length);
      }
      return;
    }

    const dragScope = st.scope || 'shelf';
    const keepInDrawer = dragScope === 'library' || Boolean(e && e.altKey);

    if (st.item.kind === 'media' && tryAttachDrawerMediaAtClient(st.lastX, st.lastY, st.item, dragScope, { keepInShelf: Boolean(e && e.altKey) })) {
      if (activeGhost) activeGhost.remove();
      clearDrawerSourceLifted(st.itemEl);
      return;
    }

    if (st.hoverCell && st.item.kind === 'media' && typeof insertItemIntoTableCell === 'function') {
      const rootMediaNode = st.item.nodes.find(n => n.id === st.item.rootNodeId) || st.item.nodes[0];
      const cellItem = rootMediaNode ? mediaNodeToTableCellItem(rootMediaNode) : null;
      if (cellItem) {
        const nodeId = st.hoverCell.dataset.tableCell;
        const tKey = st.hoverCell.dataset.tableKey || 'table';
        const r = Number(st.hoverCell.dataset.row);
        const c = Number(st.hoverCell.dataset.col);
        const inserted = insertItemIntoTableCell(nodeId, tKey, r, c, cellItem);
        if (inserted) {
          if (activeGhost) activeGhost.remove();
          if (!keepInDrawer) removeStashItem(st.stashId, { skipHistory: true, scope: 'shelf' });
          else clearDrawerSourceLifted(st.itemEl);
          toast(`Added "${st.item.title}" to table cell`);
          return;
        }
      }
    }

    if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) {
      clearDrawerSourceLifted(st.itemEl);
      openStashFocus(st.stashId, null, { incomingGhost: activeGhost, scope: dragScope });
      return;
    }

    const w = screenToWorld(st.lastX, st.lastY);
    const restored = restoreStashItemToCanvas(st.stashId, w.x, w.y, { scope: dragScope, keepInDrawer });
    if (restored) {
      setSelection([restored.id], restored.id);
      clearDrawerSourceLifted(st.itemEl);
      if (activeGhost) settleStashGhostToCanvas(activeGhost, restored.id);
      toast(dragScope === 'library' ? `Placed copy of "${st.item.title}" on canvas` : `Placed "${st.item.title}" on canvas`);
    } else if (activeGhost) {
      settleStashGhostBackToSlot(activeGhost, st.itemEl);
    } else {
      clearDrawerSourceLifted(st.itemEl);
    }
  };
  const finishDrawerAudioScrub = (e, cancelled) => {
    if (!drawerAudioScrubDrag || (e.pointerId !== undefined && e.pointerId !== drawerAudioScrubDrag.pointerId)) return false;
    const drag = drawerAudioScrubDrag;
    drawerAudioScrubDrag = null;
    drag.seekEl?.classList?.remove('is-scrubbing');
    if (!cancelled) {
      applyDrawerAudioScrubFromClientX(drag, e.clientX, true);
    } else {
      syncDrawerAudioPreviewDOM();
    }
    suppressNextClick = true;
    setTimeout(() => { suppressNextClick = false; }, 60);
    return true;
  };
  window.addEventListener('pointerup', e => {
    if (finishDrawerAudioScrub(e, false)) return;
    endDragOut(e, false);
  });
  window.addEventListener('pointercancel', e => {
    if (finishDrawerAudioScrub(e, true)) return;
    endDragOut(e, true);
  });

  // =========================================================================
  // Shelf Focus Stage — click (no drag) any stored block to center it on a
  // temporary blank white canvas and live-edit it or sift sibling items
  // =========================================================================
  let stashFocusSession = null;
  const focusBar = $('#stash-focus-bar');
  const focusPrevBtn = $('#stash-focus-prev');
  const focusNextBtn = $('#stash-focus-next');
  const focusCounterEl = $('#stash-focus-counter');
  const focusTitleEl = $('#stash-focus-title');
  const focusDoneBtn = $('#stash-focus-done');

  function isStashFocusActive() {
    return Boolean(stashFocusSession && stashFocusSession.active);
  }
  window.isStashFocusActive = isStashFocusActive;

  function syncFocusHighlightInDrawer() {
    body.querySelectorAll('.is-focus-current').forEach(el => el.classList.remove('is-focus-current'));
    if (!stashFocusSession || !stashFocusSession.stashId) return;
    const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(stashFocusSession.stashId) : stashFocusSession.stashId;
    body.querySelectorAll(`[data-stash-id="${escId}"]`).forEach(el => {
      if (el.matches('.stash-min-row, .stash-flat-card, .stash-cab-card')) el.classList.add('is-focus-current');
    });
  }

  function resolveCurrentStashSequenceIds(scope = curScope()) {
    if (searchQuery.trim()) return searchItemsGlobal(searchQuery, scope).map(it => it.id);
    if (resolveStashViewAll()) return curItems(scope).filter(Boolean).map(it => it.id);
    const style = resolveDrawerStyle();
    const fid = style === 'cabinet' ? (cabinetSubFolderId || openCabinetId) : activeFolderId;
    if (fid) return itemsInFolder(fid, { recursive: false, scope }).map(it => it.id);
    return curItems(scope).filter(Boolean).map(it => it.id);
  }

  function updateStashFocusBar() {
    if (!focusBar) return;
    if (!isStashFocusActive()) {
      focusBar.hidden = true;
      return;
    }
    const scope = stashFocusSession.scope || 'shelf';
    const total = stashFocusSession.itemIds.length;
    const idx = Math.max(0, Math.min(total - 1, stashFocusSession.activeIndex));
    const item = curItems(scope).find(it => it && it.id === stashFocusSession.stashId);
    focusBar.hidden = false;
    if (focusCounterEl) focusCounterEl.textContent = `${idx + 1} / ${total}`;
    if (focusTitleEl) focusTitleEl.textContent = item?.title || 'Block';
    if (focusPrevBtn) focusPrevBtn.disabled = idx <= 0;
    if (focusNextBtn) focusNextBtn.disabled = idx >= total - 1;
  }

  function captureFocusPositionsSnapshot(nodeList) {
    const posOut = {};
    if (!Array.isArray(nodeList)) return posOut;
    for (const n of nodeList) {
      if (!n) continue;
      const p = positions && positions[n.id];
      if (!p || !(p.width > 0) || !(p.height > 0)) continue;
      posOut[n.id] = {
        x: Math.round(p.x),
        y: Math.round(p.y),
        width: Math.round(p.width),
        height: Math.round(p.height),
        depth: Number(p.depth) || 0,
        branch: Number(p.branch) || 0,
        side: p.side || 'right'
      };
    }
    return Object.keys(posOut).length ? posOut : null;
  }

  function writeStashFocusLibrarySnapshot() {
    if (!stashFocusSession) return;
    try {
      const m = typeof activeMap === 'function' ? activeMap() : null;
      if (m) {
        m.mode = typeof normalizeWorkspaceMode === 'function' ? normalizeWorkspaceMode(stashFocusSession.savedWorkspaceMode) : stashFocusSession.savedWorkspaceMode;
        m.nodes = structuredClone(stashFocusSession.savedNodes);
        m.stashFolders = typeof ensureStashFolders === 'function' ? ensureStashFolders(stashFolders, 'shelf') : stashFolders;
        m.stashItems = structuredClone(stashItems);
        m.settings = typeof cleanSettings === 'function' ? cleanSettings(stashFocusSession.savedSettings) : stashFocusSession.savedSettings;
        m.updatedAt = Date.now();
      }
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function' && typeof STORAGE_V2_KEY !== 'undefined') {
        localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
      }
    } catch (_) {}
  }

  function syncStashFocusSessionToStore(opts = {}) {
    if (!isStashFocusActive()) return false;
    const s = stashFocusSession;
    const scope = s.scope || 'shelf';
    const list = curItems(scope);
    const itemIdx = list.findIndex(it => it && it.id === s.stashId);
    if (itemIdx < 0) {
      if (scope === 'library' && typeof saveMediaLibrary === 'function') saveMediaLibrary();
      else writeStashFocusLibrarySnapshot();
      return false;
    }
    if (!Array.isArray(nodes) || !nodes.length) return false;
    const prev = list[itemIdx];
    const clonedNodes = structuredClone(nodes).filter(Boolean).map(n => normalizeNode(n));
    const liveRoot = clonedNodes.find(n => n.id === s.rootNodeId) || clonedNodes[0];
    if (liveRoot && typeof isPageRoot === 'function' && !isPageRoot(liveRoot)) {
      liveRoot.parent = s.savedRootParent !== undefined ? s.savedRootParent : null;
    }
    const nextPositions = captureFocusPositionsSnapshot(clonedNodes) || prev.layoutPositions || undefined;
    const updatedRaw = {
      id: prev.id,
      kind: typeof classifyStashItemKind === 'function' ? classifyStashItemKind(liveRoot) : prev.kind,
      folderId: prev.folderId,
      createdAt: prev.createdAt,
      rootNodeId: liveRoot.id,
      thumbSrc: prev.thumbSrc,
      layoutPositions: nextPositions,
      layoutMeta: prev.layoutMeta,
      nodes: clonedNodes
    };
    const normalized = typeof normalizeStashItem === 'function' ? normalizeStashItem(updatedRaw, scope) : { ...prev, ...updatedRaw };
    if (normalized) {
      list[itemIdx] = normalized;
      if (focusTitleEl) focusTitleEl.textContent = normalized.title || 'Block';
    }
    if (scope === 'library') {
      if (typeof saveMediaLibrary === 'function') saveMediaLibrary();
    } else {
      writeStashFocusLibrarySnapshot();
    }
    if (opts.refreshDrawer && typeof renderStashDrawer === 'function') renderStashDrawer();
    return true;
  }
  window.syncStashFocusSessionToStore = syncStashFocusSessionToStore;

  let focusCamAnimTimer = 0;

  function getStashFocusMeta() {
    if (!isStashFocusActive()) return null;
    const scope = stashFocusSession.scope || 'shelf';
    const item = curItems(scope).find(it => it && it.id === stashFocusSession.stashId) || null;
    return {
      scope,
      stashId: stashFocusSession.stashId,
      rootNodeId: stashFocusSession.rootNodeId,
      folderId: item?.folderId || null,
      kind: item?.kind || 'card',
      mediaType: item?.meta?.mediaType || item?.meta?.subType || null
    };
  }
  window.getStashFocusMeta = getStashFocusMeta;

  function createFocusReturnGhost(rootNodeId) {
    if (typeof document === 'undefined' || !Array.isArray(nodes) || !nodes.length) return null;
    const domNodes = nodes.map(n => {
      const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(n.id) : n.id;
      return { n, el: document.querySelector(`#nodes .node[data-id="${esc}"]`), pos: positions && positions[n.id] };
    }).filter(x => x.el && x.pos);
    if (!domNodes.length) return null;

    let minScreenLeft = Infinity, minScreenTop = Infinity;
    let maxScreenRight = -Infinity, maxScreenBottom = -Infinity;
    let minWorldX = Infinity, minWorldY = Infinity;
    domNodes.forEach(({ el, pos }) => {
      const r = el.getBoundingClientRect();
      if (r.left < minScreenLeft) minScreenLeft = r.left;
      if (r.top < minScreenTop) minScreenTop = r.top;
      if (r.right > maxScreenRight) maxScreenRight = r.right;
      if (r.bottom > maxScreenBottom) maxScreenBottom = r.bottom;
      if (pos.x < minWorldX) minWorldX = pos.x;
      if (pos.y < minWorldY) minWorldY = pos.y;
    });
    const ghostW = Math.max(24, maxScreenRight - minScreenLeft);
    const ghostH = Math.max(24, maxScreenBottom - minScreenTop);
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.width = `${ghostW.toFixed(1)}px`;
    ghost.style.height = `${ghostH.toFixed(1)}px`;
    ghost.style.transform = `translate3d(${minScreenLeft.toFixed(1)}px, ${minScreenTop.toFixed(1)}px, 0) scale(1) rotate(0deg)`;

    const scaleWrap = document.createElement('div');
    scaleWrap.className = 'drag-ghost-scale';
    scaleWrap.style.transform = `scale(${pan.scale})`;
    if (domNodes.length === 1) {
      const only = domNodes[0];
      scaleWrap.appendChild(cloneCardForGhost(only.el, only.n, Math.round(only.pos.width), 'focus_ghost'));
    } else {
      domNodes.forEach(({ el, n, pos }, idx) => {
        const wrap = document.createElement('div');
        wrap.className = 'drag-ghost-item';
        wrap.style.left = `${(pos.x - minWorldX).toFixed(1)}px`;
        wrap.style.top = `${(pos.y - minWorldY).toFixed(1)}px`;
        wrap.style.zIndex = isCanvasContainer(n) ? String(1 + (pos.depth || 0)) : String(4 + (pos.depth || 0));
        wrap.appendChild(cloneCardForGhost(el, n, Math.round(pos.width), `focus_ghost_${idx}`));
        scaleWrap.appendChild(wrap);
      });
    }
    ghost.appendChild(scaleWrap);
    return ghost;
  }
  window.createFocusReturnGhost = createFocusReturnGhost;

  function settleStashGhostToFocusTarget(ghost, landedNodeId) {
    if (!ghost) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const safeId = landedNodeId && typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(landedNodeId) : landedNodeId;
    const landedEl = safeId ? document.querySelector(`#nodes .node[data-id="${safeId}"]`) : null;
    if (reduced || !landedEl) {
      if (landedEl) landedEl.style.opacity = '';
      ghost.remove();
      return;
    }
    const targetRect = landedEl.getBoundingClientRect();
    const ghostW = parseFloat(ghost.style.width) || ghost.offsetWidth || targetRect.width || 160;
    const ghostH = parseFloat(ghost.style.height) || ghost.offsetHeight || targetRect.height || 100;
    const landScale = Math.max(0.2, Math.min(2.4, Math.min(
      targetRect.width / Math.max(1, ghostW),
      targetRect.height / Math.max(1, ghostH)
    )));
    const destX = (targetRect.left + targetRect.width / 2) - ghostW / 2;
    const destY = (targetRect.top + targetRect.height / 2) - ghostH / 2;

    landedEl.style.transition = 'none';
    landedEl.style.opacity = '0';
    ghost.classList.remove('is-lifting-from-stash', 'is-media-insert-ghost', 'is-over-stash-threshold', 'is-flying-to-canvas', 'is-settling-to-stash', 'is-settling-into-open-folder');
    ghost.classList.add('is-focus-replacing');
    void ghost.offsetWidth;
    ghost.style.transform = `translate3d(${destX.toFixed(1)}px, ${destY.toFixed(1)}px, 0) scale(${landScale.toFixed(4)}) rotate(0deg)`;

    let handedOff = false;
    const finishHandoff = () => {
      if (handedOff) return;
      handedOff = true;
      if (landedEl.isConnected) {
        landedEl.style.opacity = '';
        void landedEl.offsetHeight;
      }
      ghost.remove();
      requestAnimationFrame(() => {
        if (landedEl.isConnected) landedEl.style.transition = '';
      });
    };
    ghost.addEventListener('transitionend', ev => {
      if (ev.target === ghost && ev.propertyName === 'transform') finishHandoff();
    });
    setTimeout(finishHandoff, 300);
  }

  function markStashFocusRootEl() {
    document.querySelectorAll('#nodes .node[data-focus-root="1"]').forEach(el => el.removeAttribute('data-focus-root'));
    if (!isStashFocusActive() || !stashFocusSession?.rootNodeId) return;
    const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(stashFocusSession.rootNodeId) : stashFocusSession.rootNodeId;
    const el = document.querySelector(`#nodes .node[data-id="${esc}"]`);
    if (el) el.setAttribute('data-focus-root', '1');
  }

  function centerStashFocusView(opts = {}) {
    markStashFocusRootEl();
    const vp = $('#viewport');
    const rect = vp && vp.getBoundingClientRect ? vp.getBoundingClientRect() : { width: window.innerWidth || 1280, height: window.innerHeight || 800 };
    const drawerOpen = Boolean(stashDrawerOpen && drawer && drawer.classList.contains('open'));
    const drawerW = drawerOpen ? (drawer.getBoundingClientRect().width || 320) + 24 : 0;
    const topPad = 92;
    const botPad = 92;
    const sidePad = 64;
    const availW = Math.max(260, rect.width - drawerW - sidePad * 2);
    const availH = Math.max(200, rect.height - topPad - botPad);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of (nodes || [])) {
      const p = positions && positions[n.id];
      if (!p) continue;
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x + p.width > maxX) maxX = p.x + p.width;
      if (p.y + p.height > maxY) maxY = p.y + p.height;
    }
    if (!Number.isFinite(minX)) return;
    const bw = Math.max(40, maxX - minX);
    const bh = Math.max(40, maxY - minY);
    const targetScale = opts.lockScale
      ? pan.scale
      : Math.max(0.42, Math.min(1.12, availW / bw, availH / bh));
    const centerScreenX = sidePad + availW / 2;
    const centerScreenY = topPad + availH / 2;
    const nextX = centerScreenX - (minX + bw / 2) * targetScale;
    const nextY = centerScreenY - (minY + bh / 2) * targetScale;
    const changed = Math.abs(pan.x - nextX) > 0.4 || Math.abs(pan.y - nextY) > 0.4 || Math.abs(pan.scale - targetScale) > 0.002;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stageEl = $('#stage');
    if (opts.animate && changed && !reduced && stageEl) {
      if (focusCamAnimTimer) clearTimeout(focusCamAnimTimer);
      stageEl.classList.add('is-focus-cam-anim');
      focusCamAnimTimer = setTimeout(() => {
        stageEl.classList.remove('is-focus-cam-anim');
        focusCamAnimTimer = 0;
      }, 310);
    } else if (!opts.animate && stageEl && stageEl.classList.contains('is-focus-cam-anim')) {
      if (focusCamAnimTimer) { clearTimeout(focusCamAnimTimer); focusCamAnimTimer = 0; }
      stageEl.classList.remove('is-focus-cam-anim');
    }
    pan.scale = targetScale;
    pan.x = nextX;
    pan.y = nextY;
    if (typeof updateStageTransform === 'function') updateStageTransform();
    if (typeof positionFloatBar === 'function') positionFloatBar();
  }
  window.centerStashFocusView = centerStashFocusView;

  function loadStashFocusItem(item, opts = {}) {
    if (!item || !Array.isArray(item.nodes) || !item.nodes.length) return false;
    const allWorking = structuredClone(item.nodes).filter(Boolean).map(n => normalizeNode(n));
    if (!allWorking.length) return false;
    const rootId = allWorking.some(n => n.id === item.rootNodeId) ? item.rootNodeId : allWorking[0].id;
    const allowedIds = typeof collectNodeSubtreeIds === 'function'
      ? collectNodeSubtreeIds(rootId, allWorking)
      : new Set([rootId]);
    const workingNodes = allWorking.filter(n => allowedIds.has(n.id));
    const root = workingNodes.find(n => n.id === rootId) || workingNodes[0];

    // Save root's original parent (usually null) and detach cleanly on the blank freeform focus stage
    const savedRootParent = root.parent;
    root.parent = null;

    // Preserve saved relative geometry centered around origin
    const savedPos = item.layoutPositions || null;
    if (savedPos && savedPos[root.id]) {
      const rp = savedPos[root.id];
      const baseX = Number(rp.x) || 0;
      const baseY = Number(rp.y) || 0;
      for (const wn of workingNodes) {
        const sp = savedPos[wn.id];
        if (!sp) continue;
        wn.x = Math.round((Number(sp.x) || 0) - baseX);
        wn.y = Math.round((Number(sp.y) || 0) - baseY);
        if (sp.width > 0 && (isCanvasContainer(wn) || isCanvasMedia(wn) || isStandaloneTable(wn))) {
          wn.width = Math.round(sp.width);
        }
        if (sp.height > 0 && (isCanvasContainer(wn) || isCanvasMedia(wn))) {
          wn.height = Math.round(sp.height);
        }
      }
    } else {
      root.x = 0;
      root.y = 0;
    }

    // Apply saved sequence swatches if any so focus view matches Shelf replica identically
    const seqSwatches = item?.layoutMeta?.seqSwatches || null;
    if (seqSwatches) {
      for (const wn of workingNodes) {
        if (seqSwatches[wn.id]) {
          if (!wn.style || typeof wn.style !== 'object') wn.style = {};
          for (const [k, v] of Object.entries(seqSwatches[wn.id])) {
            if (wn.style[k] === undefined || wn.style[k] === '') wn.style[k] = v;
          }
        }
      }
    }

    stashFocusSession.stashId = item.id;
    stashFocusSession.rootNodeId = root.id;
    stashFocusSession.savedRootParent = savedRootParent;
    window.__stashFocusRootNodeId = root.id;

    workspaceMode = 'freeform';
    settings.layout = 'freeform';
    nodes = workingNodes;
    history = [];
    future = [];

    if (typeof layout === 'function') layout();
    if (typeof render === 'function') render();
    if (typeof setSelection === 'function') setSelection([root.id], root.id);
    centerStashFocusView({ animate: false });
    if (opts.incomingGhost) {
      settleStashGhostToFocusTarget(opts.incomingGhost, root.id);
    } else if (opts.animate) {
      const nodesEl = $('#nodes');
      if (nodesEl) {
        nodesEl.classList.remove('is-stash-focus-switching');
        void nodesEl.offsetWidth;
        nodesEl.classList.add('is-stash-focus-switching');
      }
    }
    updateStashFocusBar();
    syncFocusHighlightInDrawer();
    return true;
  }

  function openStashFocus(stashId, sequenceIds = null, opts = {}) {
    if (!stashId) return false;
    const scope = opts.scope || curScope();
    const list = curItems(scope);
    const targetItem = list.find(it => it && it.id === stashId);
    if (!targetItem) return false;
    if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode && typeof setPageReadingMode === 'function') {
      setPageReadingMode(false);
    }

    const rawSeq = (Array.isArray(sequenceIds) && sequenceIds.length)
      ? sequenceIds.filter(id => list.some(it => it && it.id === id))
      : resolveCurrentStashSequenceIds(scope);
    const seqIds = rawSeq.includes(stashId) ? rawSeq : [stashId, ...rawSeq];
    const targetIdx = Math.max(0, seqIds.indexOf(stashId));

    if (isStashFocusActive()) {
      if (stashFocusSession.stashId === stashId && (stashFocusSession.scope || 'shelf') === scope) {
        stashFocusSession.itemIds = seqIds;
        stashFocusSession.activeIndex = targetIdx;
        centerStashFocusView({ animate: true });
        if (opts.incomingGhost) {
          settleStashGhostToFocusTarget(opts.incomingGhost, stashFocusSession.rootNodeId);
        }
        updateStashFocusBar();
        return true;
      }
      const prevStashId = stashFocusSession.stashId;
      const prevScope = stashFocusSession.scope || 'shelf';
      const prevItem = curItems(prevScope).find(it => it && it.id === prevStashId);
      const prevFolderId = prevItem?.folderId || null;
      syncStashFocusSessionToStore({ refreshDrawer: false });
      stashFocusSession.scope = scope;
      stashFocusSession.itemIds = seqIds;
      stashFocusSession.activeIndex = targetIdx;
      const ok = loadStashFocusItem(targetItem, { animate: !opts.incomingGhost, incomingGhost: opts.incomingGhost || null });
      if (typeof renderStashDrawer === 'function') renderStashDrawer();
      if (opts.incomingGhost && prevStashId) triggerStashReceivePulse(prevFolderId, prevStashId);
      return ok;
    }

    stashFocusSession = {
      active: true,
      scope,
      itemIds: seqIds,
      activeIndex: targetIdx,
      stashId,
      rootNodeId: targetItem.rootNodeId,
      savedRootParent: null,
      savedNodes: structuredClone(nodes),
      savedPan: { x: pan.x, y: pan.y, scale: pan.scale },
      savedSelection: {
        ids: typeof selectedIds !== 'undefined' ? Array.from(selectedIds) : [],
        primary: typeof selectedId !== 'undefined' ? selectedId : null
      },
      savedHistory: Array.isArray(history) ? structuredClone(history) : [],
      savedFuture: Array.isArray(future) ? structuredClone(future) : [],
      savedWorkspaceMode: workspaceMode,
      savedLayout: settings.layout,
      savedSettings: structuredClone(settings)
    };
    document.body.classList.add('is-stash-focusing');
    return loadStashFocusItem(targetItem, { animate: !opts.incomingGhost, incomingGhost: opts.incomingGhost || null });
  }
  window.openStashFocus = openStashFocus;

  function stepStashFocus(delta) {
    if (!isStashFocusActive()) return false;
    const scope = stashFocusSession.scope || 'shelf';
    const total = stashFocusSession.itemIds.length;
    if (total <= 1) return false;
    const nextIdx = Math.max(0, Math.min(total - 1, stashFocusSession.activeIndex + delta));
    if (nextIdx === stashFocusSession.activeIndex) return false;
    if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
    syncStashFocusSessionToStore({ refreshDrawer: false });
    const nextId = stashFocusSession.itemIds[nextIdx];
    const nextItem = curItems(scope).find(it => it && it.id === nextId);
    if (!nextItem) return false;
    stashFocusSession.activeIndex = nextIdx;
    const ok = loadStashFocusItem(nextItem, { animate: true });
    if (typeof renderStashDrawer === 'function') renderStashDrawer();
    return ok;
  }
  window.stepStashFocus = stepStashFocus;

  function closeStashFocus(opts = {}) {
    if (!isStashFocusActive()) return false;
    if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
    syncStashFocusSessionToStore({ refreshDrawer: false });
    const s = stashFocusSession;
    const scope = s.scope || 'shelf';
    const item = curItems(scope).find(it => it && it.id === s.stashId);
    const destFolderId = opts.targetFolderId !== undefined ? opts.targetFolderId : (item?.folderId || null);
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = !opts.instant && !reduced && opts.animateToDrawer !== false && Boolean(s.stashId);
    let returnGhost = null;
    if (shouldAnimate) {
      returnGhost = opts.prebuiltGhost || createFocusReturnGhost(s.rootNodeId);
      if (returnGhost && !returnGhost.isConnected) document.body.appendChild(returnGhost);
    } else if (opts.prebuiltGhost) {
      opts.prebuiltGhost.remove();
    }

    stashFocusSession = null;
    window.__stashFocusRootNodeId = null;
    if (focusCamAnimTimer) { clearTimeout(focusCamAnimTimer); focusCamAnimTimer = 0; }
    $('#stage')?.classList.remove('is-focus-cam-anim');
    document.body.classList.remove('is-stash-focusing', 'is-focus-replace-hover');
    if (shouldAnimate) {
      document.body.classList.add('is-stash-focus-exiting');
      setTimeout(() => document.body.classList.remove('is-stash-focus-exiting'), 290);
    }
    document.querySelectorAll('#nodes .node[data-focus-root="1"]').forEach(el => el.removeAttribute('data-focus-root'));
    const nodesEl = $('#nodes');
    if (nodesEl) nodesEl.classList.remove('is-stash-focus-switching');
    updateStashFocusBar();

    nodes = structuredClone(s.savedNodes);
    workspaceMode = s.savedWorkspaceMode;
    settings.layout = s.savedLayout;
    history = Array.isArray(s.savedHistory) ? s.savedHistory : [];
    future = Array.isArray(s.savedFuture) ? s.savedFuture : [];
    pan.x = s.savedPan.x;
    pan.y = s.savedPan.y;
    pan.scale = s.savedPan.scale;

    if (typeof layout === 'function') layout();
    if (typeof render === 'function') render();
    if (typeof setSelection === 'function') {
      setSelection(s.savedSelection.ids || [], s.savedSelection.primary || null);
    }
    if (typeof updateStageTransform === 'function') updateStageTransform();
    if (typeof renderStashDrawer === 'function') renderStashDrawer();
    if (scope === 'library' && typeof saveMediaLibrary === 'function') saveMediaLibrary();
    if (typeof persist === 'function') persist();
    if (returnGhost) {
      settleGhostToStash(returnGhost, destFolderId, s.stashId);
    }
    return true;
  }
  window.closeStashFocus = closeStashFocus;

  function handleFocusedItemRemoved(removedId) {
    if (!isStashFocusActive()) return;
    const s = stashFocusSession;
    const scope = s.scope || 'shelf';
    const list = curItems(scope);
    const nextIds = s.itemIds.filter(id => id !== removedId && list.some(it => it && it.id === id));
    if (!nextIds.length) {
      stashFocusSession.stashId = null;
      closeStashFocus();
      return;
    }
    const nextIdx = Math.min(s.activeIndex, nextIds.length - 1);
    const nextItem = list.find(it => it && it.id === nextIds[nextIdx]);
    if (!nextItem) {
      closeStashFocus();
      return;
    }
    s.itemIds = nextIds;
    s.activeIndex = nextIdx;
    loadStashFocusItem(nextItem, { animate: true });
  }

  focusPrevBtn?.addEventListener('click', e => {
    e.stopPropagation();
    stepStashFocus(-1);
  });
  focusNextBtn?.addEventListener('click', e => {
    e.stopPropagation();
    stepStashFocus(1);
  });
  focusDoneBtn?.addEventListener('click', e => {
    e.stopPropagation();
    closeStashFocus();
  });

  document.addEventListener('keydown', e => {
    if (!isStashFocusActive()) return;
    const cropModal = $('#image-crop-modal');
    if (cropModal && !cropModal.hidden) return;
    const lbModal = $('#gallery-lightbox');
    if (lbModal && !lbModal.hidden) return;
    if (optionsPopover && !optionsPopover.hidden) return;
    const activeEl = document.activeElement;
    const isTyping = Boolean(
      activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable ||
        activeEl.closest?.('[contenteditable="true"]')
      )
    );
    if (e.key === 'Escape' && !isTyping) {
      e.preventDefault();
      closeStashFocus();
    } else if (!isTyping && e.key === 'ArrowLeft') {
      e.preventDefault();
      stepStashFocus(-1);
    } else if (!isTyping && e.key === 'ArrowRight') {
      e.preventDefault();
      stepStashFocus(1);
    }
  });

  window.addEventListener('resize', () => {
    if (isStashFocusActive()) centerStashFocusView();
    if (stashDrawerOpen && resolveDrawerStyle() === 'tactile') {
      const cards = Array.from(body.querySelectorAll('.stash-sift-card'));
      if (cards.length) applySiftTransforms(cards, cards.length);
    }
  });
})();

// =========================================================================
// Slash Command Palette Controller (/table, /audio, /image, /todo, /2col...)
// =========================================================================
(function initSlashCommandPalette() {
  const menuEl = $('#slash-menu');
  const inputWrapEl = $('#slash-menu-input-wrap');
  const inputEl = $('#slash-menu-input');
  const listEl = $('#slash-menu-list');
  if (!menuEl || !listEl) return;

  let lastPointer = { x: null, y: null };
  window.addEventListener('pointermove', e => {
    lastPointer.x = e.clientX;
    lastPointer.y = e.clientY;
  }, { passive: true });

  const slashState = {
    open: false,
    mode: 'page', // 'page' | 'card' | 'global'
    host: null,
    nodeId: null,
    lineEl: null,
    tokenStart: 0,
    tokenEnd: 0,
    query: '',
    items: [],
    activeIdx: 0,
    dismissedKey: null
  };

  const SLASH_ICONS = {
    audio: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    image: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    video: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polygon points="10 9 15 12 10 15 10 9"/></svg>',
    gallery: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg>',
    pdf: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/></svg>',
    embed: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    table: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
    schedule: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    ledger: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="14" y1="4" x2="14" y2="20"/></svg>',
    h1: '<span style="font-size:11px;font-weight:700;letter-spacing:-0.03em">H1</span>',
    h2: '<span style="font-size:11px;font-weight:700;letter-spacing:-0.03em">H2</span>',
    h3: '<span style="font-size:11px;font-weight:700;letter-spacing:-0.03em">H3</span>',
    todo: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5"/><polyline points="8.5 12.2 11 14.7 16 9.5"/></svg>',
    bullet: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>',
    number: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/><path d="M4 6h1.5v4M4 10h3M4 15.5c0-.8.6-1.5 1.5-1.5s1.5.7 1.5 1.5c0 .9-1 1.4-3 2.5h3"/></svg>',
    text: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    divider: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="12" x2="21" y2="12"/></svg>',
    card: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><line x1="7" y1="10" x2="14" y2="10"/><line x1="7" y1="14" x2="17" y2="14"/></svg>',
    cols2: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    cols3: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/></svg>',
    container: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="15" x2="16" y2="15"/></svg>',
    row: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><line x1="9" y1="6" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="18"/></svg>',
    grid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    rating: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    water: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7l5.6 7a7 7 0 1 1-11.2 0l5.6-7z"/></svg>',
    clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    weekly: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="8" rx="4"/><line x1="9" y1="8" x2="9" y2="16"/><line x1="15" y1="8" x2="15" y2="16"/></svg>',
    monthly: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><circle cx="8" cy="14" r="1" fill="currentColor"/><circle cx="12" cy="14" r="1" fill="currentColor"/><circle cx="16" cy="14" r="1" fill="currentColor"/></svg>',
    meals: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.7 1.3 3 3 3h1v10M6 2v7M9 2v7M17 2v20M21 2c0 4-1.5 7-4 8"/></svg>',
    goals: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    dotgrid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="1.3"/><circle cx="12" cy="6" r="1.3"/><circle cx="18" cy="6" r="1.3"/><circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/><circle cx="6" cy="18" r="1.3"/><circle cx="12" cy="18" r="1.3"/><circle cx="18" cy="18" r="1.3"/></svg>'
  };

  function getSlashIconHtml(iconKey) {
    return SLASH_ICONS[iconKey] || SLASH_ICONS.text;
  }

  function resolveDomOffset(host, targetCleanOffset) {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    let seen = 0;
    let lastTextNode = null;
    for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
      lastTextNode = tn;
      const val = tn.nodeValue || '';
      for (let i = 0; i < val.length; i++) {
        if (seen === targetCleanOffset) {
          return { node: tn, offset: i };
        }
        const ch = val[i];
        if (ch !== '\u200B' && ch !== '\uFEFF') seen++;
      }
      if (seen === targetCleanOffset) {
        return { node: tn, offset: val.length };
      }
    }
    if (lastTextNode) return { node: lastTextNode, offset: (lastTextNode.nodeValue || '').length };
    return { node: host, offset: host.childNodes.length };
  }

  function deleteTextRangeInContentEditable(host, startOffset, endOffset) {
    if (!host || endOffset <= startOffset) return;
    const startPos = resolveDomOffset(host, startOffset);
    const endPos = resolveDomOffset(host, endOffset);
    try {
      const range = document.createRange();
      range.setStart(startPos.node, startPos.offset);
      range.setEnd(endPos.node, endPos.offset);
      range.deleteContents();
      const sel = window.getSelection();
      if (sel) {
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (_) {
      const text = String(host.textContent || '').replace(/[\u200B\uFEFF]/g, '');
      host.textContent = text.slice(0, startOffset) + text.slice(endOffset);
    }
    if (!String(host.textContent || '').replace(/[\u200B\uFEFF]/g, '') && (host.innerHTML === '<br>' || host.innerHTML === '<br/>')) {
      host.innerHTML = '';
    }
  }

  function getCaretAnchorRect(host) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && host && host.contains(sel.getRangeAt(0).startContainer)) {
      const r = sel.getRangeAt(0).cloneRange();
      r.collapse(true);
      const rects = r.getClientRects();
      if (rects && rects.length) {
        const cr = rects[0];
        if (cr.height > 0 && (cr.left > 0 || cr.top > 0)) return cr;
      }
      const br = r.getBoundingClientRect();
      if (br && br.height > 0 && (br.left > 0 || br.top > 0)) return br;
    }
    if (host && typeof host.getBoundingClientRect === 'function') {
      return host.getBoundingClientRect();
    }
    return null;
  }

  function positionSlashMenu(anchorRect) {
    const pad = 12;
    const menuW = Math.min(308, window.innerWidth - pad * 2);
    menuEl.style.width = `${menuW}px`;
    const estH = Math.min(360, menuEl.offsetHeight || 320);
    let left = Math.round((window.innerWidth - menuW) / 2);
    let top = Math.round(Math.max(76, Math.min(window.innerHeight * 0.24, window.innerHeight - estH - pad)));

    if (anchorRect) {
      left = Math.round(anchorRect.left);
      const spaceBelow = window.innerHeight - anchorRect.bottom - pad;
      const spaceAbove = anchorRect.top - pad;
      if (spaceBelow >= Math.min(estH, 210) || spaceBelow >= spaceAbove) {
        top = Math.round(anchorRect.bottom + 6);
      } else {
        top = Math.round(anchorRect.top - estH - 6);
      }
    }
    left = Math.max(pad, Math.min(window.innerWidth - menuW - pad, left));
    top = Math.max(pad, Math.min(window.innerHeight - Math.min(estH, 260) - pad, top));
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
  }

  function closeSlashMenu(opts = {}) {
    if (!slashState.open && menuEl.hidden) return;
    slashState.open = false;
    slashState.items = [];
    slashState.activeIdx = 0;
    if (!opts.keepDismissed) slashState.dismissedKey = null;
    slashState.host = null;
    slashState.nodeId = null;
    slashState.lineEl = null;
    menuEl.hidden = true;
    if (inputEl) inputEl.value = '';
  }
  window.closeSlashMenu = closeSlashMenu;

  function escSlash(s) {
    if (typeof escapeHTML === 'function') return escapeHTML(s);
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderSlashMenu() {
    const items = slashState.items;
    if (slashState.activeIdx >= items.length) slashState.activeIdx = Math.max(0, items.length - 1);
    if (!items.length) {
      const qLabel = escSlash(slashState.query || '');
      listEl.innerHTML = `<div class="slash-menu-empty">No blocks match “/${qLabel}”</div>`;
      return;
    }
    const showGroups = !String(slashState.query || '').trim();
    let html = '';
    let lastGroup = '';
    for (let i = 0; i < items.length; i++) {
      const cmd = items[i];
      if (showGroups && cmd.group && cmd.group !== lastGroup) {
        lastGroup = cmd.group;
        html += `<div class="slash-menu-group">${escSlash(cmd.group)}</div>`;
      }
      const activeCls = i === slashState.activeIdx ? ' is-active' : '';
      html += `<button type="button" class="slash-menu-item${activeCls}" role="option" aria-selected="${i === slashState.activeIdx ? 'true' : 'false'}" data-slash-idx="${i}" data-slash-id="${escSlash(cmd.id)}">`
        + `<span class="slash-item-ico">${getSlashIconHtml(cmd.icon)}</span>`
        + `<span class="slash-item-copy">`
        + `<span class="slash-item-title">${escSlash(cmd.label)}</span>`
        + `<span class="slash-item-desc">${escSlash(cmd.desc || '')}</span>`
        + `</span>`
        + `<span class="slash-item-cmd">/${escSlash(cmd.slash)}</span>`
        + `</button>`;
    }
    listEl.innerHTML = html;
    const activeEl = listEl.querySelector('.slash-menu-item.is-active');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }

  function updateSlashActiveDom(nextIdx) {
    if (!slashState.items.length) return;
    const clamped = ((nextIdx % slashState.items.length) + slashState.items.length) % slashState.items.length;
    if (clamped === slashState.activeIdx) return;
    const prevEl = listEl.querySelector(`.slash-menu-item[data-slash-idx="${slashState.activeIdx}"]`);
    if (prevEl) {
      prevEl.classList.remove('is-active');
      prevEl.setAttribute('aria-selected', 'false');
    }
    slashState.activeIdx = clamped;
    const nextEl = listEl.querySelector(`.slash-menu-item[data-slash-idx="${clamped}"]`);
    if (nextEl) {
      nextEl.classList.add('is-active');
      nextEl.setAttribute('aria-selected', 'true');
      if (typeof nextEl.scrollIntoView === 'function') {
        nextEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function detectInlineSlashHost(el) {
    if (!el || typeof el.closest !== 'function') return null;
    const host = el.closest('[data-edit-title], [data-note-line-body], [data-textbox-editor]');
    if (!host) return null;
    const cardEl = host.closest('.node');
    if (!cardEl || !cardEl.dataset.id) return null;
    const targetNode = node(cardEl.dataset.id);
    if (!targetNode) return null;
    if (typeof isPageTextBlock === 'function' && isPageTextBlock(targetNode) && host.matches('[data-edit-title]')) {
      return { host, nodeId: targetNode.id, mode: 'page', lineEl: null };
    }
    if (host.matches('[data-note-line-body]')) {
      return { host, nodeId: targetNode.id, mode: 'card', lineEl: host.closest('.note-line') };
    }
    if (host.matches('[data-textbox-editor]')) {
      return { host, nodeId: targetNode.id, mode: 'card', lineEl: host.closest('.note-line') };
    }
    if (host.matches('[data-edit-title]') && !isCanvasContainer(targetNode) && !isCanvasMedia(targetNode) && !(typeof isStandaloneTable === 'function' && isStandaloneTable(targetNode))) {
      return { host, nodeId: targetNode.id, mode: 'card', lineEl: null };
    }
    return null;
  }

  function syncInlineSlashMenuForEl(el) {
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) {
      closeSlashMenu();
      return;
    }
    const info = detectInlineSlashHost(el);
    if (!info) {
      if (slashState.open && slashState.mode !== 'global') closeSlashMenu();
      return;
    }
    if (!isCaretCollapsed(info.host)) {
      if (slashState.open && slashState.mode !== 'global') closeSlashMenu();
      return;
    }
    const cleanText = String(info.host.textContent || '').replace(/[\u200B\uFEFF]/g, '');
    const caret = getCaretOffset(info.host);
    const match = typeof extractSlashQueryAtCaret === 'function'
      ? extractSlashQueryAtCaret(cleanText, caret)
      : null;
    if (!match) {
      slashState.dismissedKey = null;
      if (slashState.open && slashState.mode !== 'global') closeSlashMenu();
      return;
    }
    const dismissKey = `${info.nodeId}:${match.start}:${match.token}`;
    if (slashState.dismissedKey === dismissKey) {
      return;
    }
    slashState.dismissedKey = null;

    const prevQuery = slashState.query;
    const wasOpen = slashState.open && slashState.mode === info.mode && slashState.host === info.host;
    slashState.open = true;
    slashState.mode = info.mode;
    slashState.host = info.host;
    slashState.nodeId = info.nodeId;
    slashState.lineEl = info.lineEl;
    slashState.tokenStart = match.start;
    slashState.tokenEnd = match.end;
    slashState.query = match.query;
    slashState.items = typeof filterSlashCommands === 'function'
      ? filterSlashCommands(match.query, info.mode)
      : [];
    if (!wasOpen || prevQuery !== match.query) {
      slashState.activeIdx = 0;
    }
    if (inputWrapEl) inputWrapEl.hidden = false;
    if (inputEl && document.activeElement !== inputEl) {
      inputEl.value = match.query || '';
    }
    menuEl.hidden = false;
    renderSlashMenu();
    positionSlashMenu(getCaretAnchorRect(info.host));
    if (!wasOpen && inputEl) {
      inputEl.focus({ preventScroll: true });
      const endPos = inputEl.value.length;
      if (typeof inputEl.setSelectionRange === 'function') {
        inputEl.setSelectionRange(endPos, endPos);
      }
    }
  }

  function openGlobalSlashMenu() {
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
    if (typeof closeOverlays === 'function') closeOverlays();
    if (editingNodeId) commitInlineEdit(true);
    if (editingNoteId) commitNoteEdit(true);

    slashState.open = true;
    slashState.mode = 'global';
    slashState.host = null;
    slashState.nodeId = null;
    slashState.lineEl = null;
    slashState.tokenStart = 0;
    slashState.tokenEnd = 0;
    slashState.query = '';
    slashState.dismissedKey = null;
    slashState.items = typeof filterSlashCommands === 'function'
      ? filterSlashCommands('', 'global')
      : [];
    slashState.activeIdx = 0;

    if (inputWrapEl) inputWrapEl.hidden = false;
    if (inputEl) inputEl.value = '';
    menuEl.hidden = false;
    renderSlashMenu();

    let anchorRect = null;
    const vp = $('#viewport');
    if (vp && lastPointer.x !== null && lastPointer.y !== null) {
      const vr = vp.getBoundingClientRect();
      if (lastPointer.x >= vr.left + 20 && lastPointer.x <= vr.right - 20 && lastPointer.y >= vr.top + 20 && lastPointer.y <= vr.bottom - 20) {
        anchorRect = { left: lastPointer.x, top: lastPointer.y, bottom: lastPointer.y, right: lastPointer.x, width: 0, height: 0 };
      }
    }
    positionSlashMenu(anchorRect);
    if (inputEl) {
      inputEl.focus({ preventScroll: true });
    }
  }
  window.openGlobalSlashMenu = openGlobalSlashMenu;

  function runSlashCommand(cmd) {
    if (!cmd) {
      closeSlashMenu();
      return false;
    }
    const mode = slashState.mode;
    const host = slashState.host;
    const nodeId = slashState.nodeId;
    const lineEl = slashState.lineEl;
    const tokenStart = slashState.tokenStart;
    const tokenEnd = slashState.tokenEnd;
    closeSlashMenu();

    if (mode === 'global') {
      if (typeof executeSlashCommandGlobal === 'function') {
        executeSlashCommandGlobal(cmd.id);
      }
      return true;
    }

    if (!host || !host.isConnected || !nodeId) return false;
    deleteTextRangeInContentEditable(host, tokenStart, tokenEnd);

    if (mode === 'page') {
      const remainingText = cardTextValue(host).trim();
      const remainingHtml = cardInlineHTML(host).trim();
      const created = typeof executeSlashCommandOnPageNode === 'function'
        ? executeSlashCommandOnPageNode(nodeId, cmd.id, { remainingText, remainingHtml })
        : null;
      if (created && cmd.action && (cmd.action.type === 'heading' || cmd.action.type === 'list' || cmd.action.type === 'text')) {
        const freshHost = $(`.node[data-id="${CSS.escape(created.id)}"] [data-edit-title="${CSS.escape(created.id)}"]`);
        if (freshHost) {
          setCaretOffset(freshHost, String(freshHost.textContent || '').replace(/[\u200B\uFEFF]/g, '').length);
        }
      }
      return Boolean(created);
    }

    if (mode === 'card') {
      const target = node(nodeId);
      if (!target) return false;

      // 1. Inside card note line ([data-note-line-body])
      if (host.matches('[data-note-line-body]')) {
        syncLineEmptyState(host);
        if (cmd.action?.type === 'list' && lineEl) {
          convertNoteLineType(lineEl, cmd.action.lineType, false);
          startBulletAt(host, getCaretOffset(host), cmd.action.lineType, false);
          return true;
        }
        commitNoteEdit(true, true);
        if (typeof executeSlashCommandInCard === 'function') {
          executeSlashCommandInCard(nodeId, cmd.id, { pushHistory: true });
        }
        return true;
      }

      // 2. Inside card textbox / paragraph editor ([data-textbox-editor])
      if (host.matches('[data-textbox-editor]')) {
        const blkId = host.dataset.textboxEditor;
        const blk = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === blkId) : null;
        if (cmd.action?.type === 'list' && blk && blk.kind === 'textbox') {
          startBulletAt(host, getCaretOffset(host), cmd.action.lineType, false);
          return true;
        }
        if (blk) {
          blk.text = cardTextValue(host);
          blk.html = blk.text.trim() ? cardInlineHTML(host) : '';
        }
        let dropIdx = -1;
        if (blk && Array.isArray(target.blockOrder)) {
          const topKey = (typeof ancestorTextBoxOf === 'function' && ancestorTextBoxOf(target, blk.id)?.id) || blk.id;
          const idx = target.blockOrder.indexOf(topKey);
          if (idx >= 0) dropIdx = idx + 1;
        }
        if (document.activeElement === host) host.blur();
        if (typeof executeSlashCommandInCard === 'function') {
          executeSlashCommandInCard(nodeId, cmd.id, { pushHistory: true, dropBlockIndex: dropIdx });
        }
        return true;
      }

      // 3. Inside regular card title ([data-edit-title])
      if (editingNodeId === nodeId) {
        commitInlineEdit(true, true);
      }
      if (typeof executeSlashCommandInCard === 'function') {
        executeSlashCommandInCard(nodeId, cmd.id, { pushHistory: true });
      }
      return true;
    }

    return false;
  }

  // Inline typing & caret movement tracking inside #nodes
  $('#nodes').addEventListener('input', e => {
    if (e.isComposing) return;
    const host = e.target?.closest?.('[data-edit-title], [data-note-line-body], [data-textbox-editor]');
    if (host) {
      syncInlineSlashMenuForEl(host);
    }
  });

  $('#nodes').addEventListener('keyup', e => {
    if (e.key === 'Escape' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Tab') return;
    const host = e.target?.closest?.('[data-edit-title], [data-note-line-body], [data-textbox-editor]');
    if (host && slashState.open && slashState.mode !== 'global') {
      syncInlineSlashMenuForEl(host);
    }
  });

  $('#nodes').addEventListener('mouseup', e => {
    if (slashState.open && slashState.mode !== 'global') {
      const host = e.target.closest?.('[data-edit-title], [data-note-line-body], [data-textbox-editor]');
      if (host) syncInlineSlashMenuForEl(host);
    }
  });

  // Search bar input filters in ALL slash modes (page, card, and global)
  if (inputEl) {
    inputEl.addEventListener('input', () => {
      if (!slashState.open) return;
      const q = String(inputEl.value || '').replace(/^\/+/, '');
      slashState.query = q;
      slashState.items = typeof filterSlashCommands === 'function'
        ? filterSlashCommands(q, slashState.mode)
        : [];
      slashState.activeIdx = 0;
      renderSlashMenu();
    });
  }

  // Click / hover selection in #slash-menu-list (prevent editor blur on mousedown!)
  listEl.addEventListener('mousedown', e => {
    e.preventDefault();
  });

  listEl.addEventListener('pointermove', e => {
    const itemBtn = e.target.closest('[data-slash-idx]');
    if (!itemBtn) return;
    const idx = Number(itemBtn.dataset.slashIdx);
    if (Number.isInteger(idx)) updateSlashActiveDom(idx);
  });

  listEl.addEventListener('click', e => {
    const itemBtn = e.target.closest('[data-slash-idx]');
    if (!itemBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const idx = Number(itemBtn.dataset.slashIdx);
    const cmd = slashState.items[idx];
    if (cmd) runSlashCommand(cmd);
  });

  // Close when clicking outside #slash-menu and the active editor host
  document.addEventListener('pointerdown', e => {
    if (!slashState.open) return;
    if (menuEl.contains(e.target)) return;
    if (slashState.host && slashState.host.contains(e.target)) return;
    const wasInline = slashState.mode !== 'global';
    const prevHost = slashState.host;
    closeSlashMenu();
    if (wasInline && prevHost && document.activeElement === inputEl) {
      if (editingNodeId) commitInlineEdit(true);
      if (editingNoteId) commitNoteEdit(true);
    }
  }, true);

  // Capture-phase keyboard controller (runs BEFORE handleCardTextKey on #nodes)
  document.addEventListener('keydown', e => {
    if (slashState.open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        updateSlashActiveDom(slashState.activeIdx + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        updateSlashActiveDom(slashState.activeIdx - 1);
        return;
      }
      if (e.key === 'Backspace' && document.activeElement === inputEl && inputEl && inputEl.value === '' && slashState.mode !== 'global') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const host = slashState.host;
        const start = slashState.tokenStart;
        const end = slashState.tokenEnd;
        closeSlashMenu();
        if (host && host.isConnected) {
          deleteTextRangeInContentEditable(host, start, end);
          setCaretOffset(host, start);
        }
        return;
      }
      if (e.key === ' ' && document.activeElement === inputEl && inputEl && inputEl.value === '' && slashState.mode !== 'global') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const host = slashState.host;
        const end = slashState.tokenEnd;
        if (slashState.nodeId) {
          slashState.dismissedKey = `${slashState.nodeId}:${slashState.tokenStart}:/`;
        }
        closeSlashMenu({ keepDismissed: true });
        if (host && host.isConnected) {
          setCaretOffset(host, end);
          try { document.execCommand('insertText', false, ' '); } catch (_) {}
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const host = slashState.host;
        const end = slashState.tokenEnd;
        if (slashState.mode !== 'global' && slashState.nodeId) {
          slashState.dismissedKey = `${slashState.nodeId}:${slashState.tokenStart}:/${slashState.query}`;
          closeSlashMenu({ keepDismissed: true });
          if (host && host.isConnected) setCaretOffset(host, end);
        } else {
          closeSlashMenu();
        }
        return;
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const chosen = slashState.items[slashState.activeIdx] || null;
        if (chosen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          runSlashCommand(chosen);
          return;
        }
        // No match: close menu and return focus to inline editor if applicable
        const host = slashState.host;
        const end = slashState.tokenEnd;
        const wasInSearch = document.activeElement === inputEl;
        closeSlashMenu();
        if (wasInSearch && host && host.isConnected) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setCaretOffset(host, end);
        }
        return;
      }
      return;
    }

    // Global '/' quick-slash trigger when not focused in any input/editor/modal
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
      if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return;
      if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) return;
      const activeEl = document.activeElement;
      const isEditable = Boolean(
        activeEl && (
          activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable ||
          activeEl.closest?.('[contenteditable="true"]')
        )
      );
      if (isEditable) return;
      const blockingOpen = Boolean(
        ($('#image-crop-modal') && !$('#image-crop-modal').hidden) ||
        ($('#gallery-lightbox') && !$('#gallery-lightbox').hidden) ||
        ($('#cc-overlay') && !$('#cc-overlay').hidden) ||
        ($('#context-menu') && !$('#context-menu').hidden)
      );
      if (blockingOpen) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openGlobalSlashMenu();
    }
  }, true);
})();

loadUserLibrary();
loadFontLib();
loadLibrary();
if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
if (typeof renderStashDrawer === 'function') renderStashDrawer();
layout();
render();
fitView();
