/** Tiny DOM helpers — no framework, no globals. */

export function createEl(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key === 'html') el.innerHTML = value;
    else if (key === 'text') el.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined) continue;
    el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
}

export const isElement = (n) => !!n && n.nodeType === Node.ELEMENT_NODE;

export const closest = (node, selector, root) => {
  let n = isElement(node) ? node : node?.parentElement;
  while (n && n !== root) {
    if (n.matches?.(selector)) return n;
    n = n.parentElement;
  }
  return null;
};

/** Index path of `node` relative to `root` — used to persist the caret. */
export function getNodePath(node, root) {
  const path = [];
  let n = node;
  while (n && n !== root) {
    const parent = n.parentNode;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.childNodes, n));
    n = parent;
  }
  return n === root ? path : null;
}

export function getNodeByPath(path, root) {
  let node = root;
  for (const index of path) {
    if (!node || !node.childNodes[index]) return null;
    node = node.childNodes[index];
  }
  return node;
}

/** Replace an element with its children. */
export function unwrap(el) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** Remove an element but keep its text content. */
export function removeKeepText(el) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** Is this block element visually empty? */
export function isBlockEmpty(el) {
  if (!el) return true;
  if (el.textContent.trim()) return false;
  return !el.querySelector('img, video, iframe, hr, table');
}

/** Deep-clone a node without touching listeners. */
export const cloneNode = (node) => node.cloneNode(true);