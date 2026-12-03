import { getRange, setRange } from '../utils/SelectionUtils.js';

/**
 * Apply a CSS property to the current selection as a <span>.
 * Falls back gracefully when the range crosses element boundaries.
 */
export function applyInlineStyle(root, property, value) {
  const range = getRange();
  if (!range) return;

  const cssProp = property.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

  if (range.collapsed) {
    // Insert an anchor span so subsequently typed text inherits the style.
    const span = document.createElement('span');
    span.style.setProperty(cssProp, value);
    span.appendChild(document.createTextNode('\u200B'));
    range.insertNode(span);
    const caret = document.createRange();
    caret.setStart(span.firstChild, 1);
    caret.collapse(true);
    setRange(caret);
    return;
  }

  const span = document.createElement('span');
  span.style.setProperty(cssProp, value);

  try {
    range.surroundContents(span);
  } catch {
    span.appendChild(range.extractContents());
    range.insertNode(span);
  }

  const selection = document.createRange();
  selection.selectNodeContents(span);
  setRange(selection);
}