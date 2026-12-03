import { getNodePath, getNodeByPath, isElement, closest } from './DOMUtils.js';

export function getSelection() {
  return window.getSelection();
}

export function getRange() {
  const sel = getSelection();
  return sel && sel.rangeCount ? sel.getRangeAt(0) : null;
}

export function setRange(range) {
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Persist caret as { path, offset, endPath, endOffset } relative to root. */
export function saveCaret(root) {
  const range = getRange();
  if (!range) return null;
  const startPath = getNodePath(range.startContainer, root);
  const endPath = getNodePath(range.endContainer, root);
  if (!startPath || !endPath) return null;
  return {
    path: startPath,
    offset: range.startOffset,
    endPath,
    endOffset: range.endOffset,
    collapsed: range.collapsed,
  };
}

export function restoreCaret(root, caret) {
  if (!caret) return false;
  const startNode = getNodeByPath(caret.path, root);
  if (!startNode) return false;
  const range = document.createRange();
  try {
    range.setStart(startNode, Math.min(caret.offset, startNode.nodeType === 3
      ? startNode.length : startNode.childNodes.length));
    const endNode = getNodeByPath(caret.endPath, root) || startNode;
    range.setEnd(endNode, Math.min(caret.endOffset, endNode.nodeType === 3
      ? endNode.length : endNode.childNodes.length));
    if (caret.collapsed) range.collapse(true);
    setRange(range);
    return true;
  } catch {
    return false;
  }
}

/** Nearest block-level ancestor of the caret (p, h1-6, li, blockquote, td…). */
export function getBlockElement(root) {
  const range = getRange();
  if (!range) return null;
  const node = range.startContainer;
  return closest(node, 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,td,th,div', root)
      || (isElement(node) ? node : node.parentElement);
}

/** All table cells intersecting the current selection. */
export function getSelectedCells(root) {
  const range = getRange();
  if (!range) return [];
  const startCell = closest(range.startContainer, 'td,th', root);
  const endCell = closest(range.endContainer, 'td,th', root);
  if (!startCell) return [];
  const table = startCell.closest('table');
  if (!table) return [];
  if (range.collapsed || startCell === endCell) return [startCell];
  return Array.from(table.querySelectorAll('td,th'))
    .filter((cell) => range.intersectsNode(cell));
}

/** All text nodes inside a range. */
export function getTextNodes(range) {
  const root = range.commonAncestorContainer;
  const container = root.nodeType === 3 ? root.parentNode : root;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (range.intersectsNode(node)) nodes.push(node);
  }
  return nodes;
}

/** Wrap the current selection in an element. Returns the wrapper. */
export function wrapRange(range, tagName, attrs = {}) {
  const wrapper = document.createElement(tagName);
  for (const [k, v] of Object.entries(attrs)) wrapper.setAttribute(k, v);
  try {
    range.surroundContents(wrapper);
  } catch {
    // Range partially selects element boundaries — fall back to extraction.
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);
  }
  return wrapper;
}