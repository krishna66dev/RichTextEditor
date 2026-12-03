import { mergeDeep } from '../utils/Helpers.js';

/** Toolbar presets — arrays of groups; each group is a row of item ids. */
export const toolbarPresets = {
  full: [
    ['undo', 'redo'],
    ['heading', 'fontFamily', 'fontSize'],
    ['bold', 'italic', 'underline', 'strikeThrough', 'superscript', 'subscript', 'textColor', 'backgroundColor'],
    ['alignLeft', 'alignCenter', 'alignRight', 'alignJustify'],
    ['bulletedList', 'numberedList', 'outdent', 'indent', 'blockquote', 'horizontalRule'],
    ['link', 'unlink', 'image', 'video'],
    ['table'],
    ['removeFormat', 'findReplace', 'source', 'fullscreen'],
  ],
  basic: [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline', 'strikeThrough', 'textColor'],
    ['alignLeft', 'alignCenter', 'alignRight'],
    ['bulletedList', 'numberedList'],
    ['link', 'image'],
    ['table'],
    ['removeFormat'],
  ],
  minimal: [
    ['bold', 'italic', 'underline'],
    ['link'],
  ],
};

export const defaultConfig = {
  placeholder: '',
  height: 350,
  minHeight: 150,
  editable: true,
  toolbar: 'full',            // 'full' | 'basic' | 'minimal' | array of groups
  tableResize: true,
  wordCount: true,
  showStatusbar: true,
  showSourceButton: true,
  maxHistory: 100,
  theme: 'light',             // light | dark
  sanitizePaste: true,
  autoFocus: false,

  /* Event callbacks (all optional). */
  onChange: null,
  onFocus: null,
  onBlur: null,
  onInit: null,
  onDestroy: null,
  onReady: null,
  onError: null,
};

export function resolveConfig(userConfig = {}) {
  const config = mergeDeep(defaultConfig, userConfig);

  if (typeof config.toolbar === 'string') {
    config.toolbarGroups = toolbarPresets[config.toolbar] || toolbarPresets.full;
  } else if (Array.isArray(config.toolbar)) {
    config.toolbarGroups = config.toolbar;
  }

  // Wire callbacks into the event emitter.
  config._callbacks = {
    init: config.onInit,
    ready: config.onReady,
    change: config.onChange,
    focus: config.onFocus,
    blur: config.onBlur,
    destroy: config.onDestroy,
    error: config.onError,
  };
  return config;
}