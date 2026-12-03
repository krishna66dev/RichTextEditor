import { Editor } from './core/Editor.js';


if (typeof window !== 'undefined') {
  window.MyRichTextEditor = Editor;
}
export { Editor };
export default Editor;

/* Optional global for plain <script type="module"> usage. */
if (typeof window !== 'undefined') {
  window.MyRichTextEditor = Editor;
}