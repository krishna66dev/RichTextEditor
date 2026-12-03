# My Rich Text Editor

A modular, dependency-free rich text editor built with HTML, CSS and vanilla ES6+.

## Installation
Copy the `src/` and `styles/` folders into your project and link the stylesheets:

<link rel="stylesheet" href="styles/editor.css">
<link rel="stylesheet" href="styles/toolbar.css">
<link rel="stylesheet" href="styles/table.css">
<link rel="stylesheet" href="styles/themes.css">

## Initialization
import MyRichTextEditor from './src/index.js';

const editor = new MyRichTextEditor('#Terms', {
  placeholder: 'Enter terms…',
  height: 350,
  toolbar: 'full',        // 'full' | 'basic' | 'minimal' | custom groups
  editable: true,
  tableResize: true,
  wordCount: true,
  theme: 'light',
  onChange: ({ source }) => console.log(source),
});

`#Terms` may be a `<textarea>` (auto-hidden and mirrored on change) or a `<div>`.

## Configuration
| Option | Type | Default | Description |
|---|---|---|---|
| placeholder | string | `''` | Placeholder shown while empty |
| height | number | `350` | Editing area height (px) |
| minHeight | number | `150` | Minimum height (px) |
| editable | boolean | `true` | Initial read-only state |
| toolbar | string \| array | `'full'` | Preset name or custom groups |
| tableResize | boolean | `true` | Enable drag column resizing |
| wordCount | boolean | `true` | Show word/character counters |
| showStatusbar | boolean | `true` | Show the bottom status bar |
| maxHistory | number | `100` | Undo stack depth |
| theme | `'light' \| 'dark'` | `'light'` | Colour theme |
| sanitizePaste | boolean | `true` | Sanitize pasted HTML |

Callbacks: `onInit`, `onReady`, `onChange`, `onFocus`, `onBlur`, `onDestroy`, `onError`.

## Custom toolbar
new MyRichTextEditor('#Editor', {
  toolbar: [
    ['undo', 'redo'],
    ['bold', 'italic', 'underline', 'textColor', 'backgroundColor'],
    ['table'],
    ['source'],
  ],
});

Available item ids: `undo redo heading fontFamily fontSize bold italic underline
strikeThrough superscript subscript textColor backgroundColor alignLeft
alignCenter alignRight alignJustify bulletedList numberedList outdent indent
blockquote horizontalRule link unlink image video table removeFormat
findReplace source fullscreen`.

## Public API
editor.getHTML() / setHTML(html)
editor.getText() / setText(text)
editor.clear()
editor.enable() / disable() / isEnabled()
editor.focus()
editor.undo() / redo()
editor.insertHTML(html) / insertText(text)
editor.getWordCount() / getCharacterCount()
editor.toggleFullscreen() / toggleSourceView()
editor.saveSelection() / restoreSelection(range)
editor.on(event, handler) / off(event, handler)
editor.destroy()

## Commands
editor.commands.execute('bold');
editor.commands.execute('insertTable', { rows: 4, cols: 5 });
editor.commands.execute('mergeCells');
editor.commands.execute('cellBackground', '#fff3cd');
editor.commands.execute('insertLink', { url: 'https://example.com', text: 'Example', newTab: true });
editor.commands.execute('insertImage', { src: 'https://…', alt: 'Photo', width: 320 });
editor.commands.execute('insertVideo', 'https://youtu.be/dQw4w9WgXcQ');

## Table column resizing
Hover any interior cell border → a blue grip appears.
Drag it: the two adjacent `<col>` widths change by equal and opposite amounts,
respecting a 40 px minimum. Widths are stored in a `<colgroup>` and therefore
survive `getHTML()` / `setHTML()` round-trips.

## Events
editor.on('change', ({ source }) => { … });     // source: user | api | history | source
editor.on('selectionchange', ({ range }) => { … });
editor.on('history:change', ({ canUndo, canRedo }) => { … });
editor.on('focus' | 'blur' | 'init' | 'ready' | 'destroy' | 'error', …);

## Security
All HTML entering the editor (`setHTML`, `insertHTML`, paste, drop) and leaving it
(`getHTML`) passes through `utils/Sanitizer.js`:
- tag whitelist, attribute whitelist, CSS-property whitelist
- `javascript:`, `vbscript:`, `data:text/html` URLs blocked
- `on*` handlers and `srcdoc` stripped
- iframes restricted to a host whitelist (YouTube, Vimeo, Dailymotion, SoundCloud)

## Troubleshooting
| Symptom | Fix |
|---|---|
| Nothing renders | Serve over HTTP — ES modules fail on `file://` |
| Toolbar buttons do nothing | Ensure `styles/*.css` are linked and the editor was initialized once |
| Column widths lost after save | Keep the `<colgroup>` in the saved HTML (it is emitted automatically) |
| Undo does nothing | History starts after `ready`; the first snapshot is the initial content |
| Paste inserts raw markup | Pass `sanitizePaste: true` (default) or use Shift+Insert for plain text |