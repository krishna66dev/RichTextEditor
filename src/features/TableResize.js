import { buildGrid } from './Tables.js';
import { createEl } from '../utils/DOMUtils.js';
import { clamp } from '../utils/Helpers.js';

const MIN_WIDTH = 40;
const MAX_WIDTH = 900;
const HANDLE_CLASS = 'rte-col-resize';

/**
 * Genuine drag-to-resize for table columns.
 *
 * Model: a <colgroup> of <col> elements with pixel widths. On the first resize
 * of a table we measure the natural column widths, materialise the colgroup,
 * and switch the table to `table-layout: fixed` — after that every drag simply
 * rewrites two <col> widths, which is O(1) and never disturbs merged cells.
 */
export class TableResize {
  constructor(editor) {
    this.editor = editor;
    this.enabled = editor.config.tableResize;
    this._handles = [];
    this._dragging = false;
    this._activeTable = null;
    this._raf = null;

    this._onMove = this._onMove.bind(this);
    this._onLeave = this._onLeave.bind(this);
    this._onDown = this._onDown.bind(this);

    this._bind();
  }

  _bind() {
    const wrap = this.editor.contentWrap;
    wrap.addEventListener('mousemove', this._onMove);
    wrap.addEventListener('mouseleave', this._onLeave);
    wrap.addEventListener('mousedown', this._onDown);
  }

  /* ------------------------------------------------------------ hover */

  _onMove(event) {
    if (!this.enabled || this._dragging) return;
    if (event.target.classList?.contains(HANDLE_CLASS)) return;

    const cell = event.target.closest?.('td,th');
    if (!cell) { this._clearHandles(); return; }

    const table = cell.closest('table');
    if (!table) { this._clearHandles(); return; }

    if (this._activeTable !== table) {
      this._activeTable = table;
    }
    this._renderHandles(table, cell.parentElement);
  }

  _onLeave() {
    if (!this._dragging) this._clearHandles();
  }

  _clearHandles() {
    this._handles.forEach((h) => h.remove());
    this._handles = [];
    this._activeTable = null;
  }

  /** Draw one grip per interior column boundary of the hovered row. */
  _renderHandles(table, row) {
    this._clearHandles();

    const wrapRect = this.editor.contentWrap.getBoundingClientRect();
    const tableRect = table.getBoundingClientRect();

    // Column index bookkeeping for the hovered row.
    const cells = Array.from(row.cells);
    let colIndex = 0;

    cells.forEach((cell, i) => {
      const span = cell.colSpan || 1;
      colIndex += span;

      // No grip after the last cell of the row.
      if (i === cells.length - 1) return;

      const rect = cell.getBoundingClientRect();
      const handle = createEl('div', {
        class: HANDLE_CLASS,
        style: {
          left: `${rect.right - wrapRect.left - 3}px`,
          top: `${tableRect.top - wrapRect.top}px`,
          height: `${tableRect.height}px`,
        },
      });
      handle._table = table;
      handle._leftCol = colIndex - 1;
      handle._rightCol = colIndex;

      this.editor.contentWrap.appendChild(handle);
      this._handles.push(handle);
    });
  }

  /* ------------------------------------------------------------- drag */

  _onDown(event) {
    const handle = event.target;
    if (!handle.classList?.contains(HANDLE_CLASS)) return;

    event.preventDefault();
    event.stopPropagation();

    const table = handle._table;
    if (!table) return;

    const { cols } = this._ensureColgroup(table);
    const leftCol = cols[handle._leftCol];
    const rightCol = cols[handle._rightCol];
    if (!leftCol || !rightCol) return;

    this._dragging = true;
    this.editor.editable.style.cursor = 'col-resize';
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const startX = event.clientX;
    const startLeft = parseFloat(leftCol.style.width) || 100;
    const startRight = parseFloat(rightCol.style.width) || 100;

    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const newLeft = clamp(startLeft + dx, MIN_WIDTH, MAX_WIDTH);
      const appliedDx = newLeft - startLeft;
      const newRight = clamp(startRight - appliedDx, MIN_WIDTH, MAX_WIDTH);

      leftCol.style.width = `${newLeft}px`;
      rightCol.style.width = `${newRight}px`;

      // Keep the table's total width consistent with the column model.
      const total = cols.reduce((sum, col) => sum + (parseFloat(col.style.width) || 0), 0);
      table.style.width = `${total}px`;
    };

    const onUp = () => {
      this._dragging = false;
      this.editor.editable.style.cursor = '';
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      this._clearHandles();
      this.editor._onContentChanged();
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  /* -------------------------------------------------------- colgroup */

  /**
   * Ensure the table has a colgroup whose <col> widths are in pixels.
   * Widths are measured from live layout the first time only.
   */
  _ensureColgroup(table) {
    const { grid } = buildGrid(table);
    const colCount = grid.reduce((max, row) => Math.max(max, row.length), 0) || 1;

    let colgroup = table.querySelector('colgroup');
    if (!colgroup) {
      colgroup = document.createElement('colgroup');
      table.insertBefore(colgroup, table.firstChild);
    }

    while (colgroup.children.length < colCount) {
      colgroup.appendChild(document.createElement('col'));
    }
    while (colgroup.children.length > colCount) {
      colgroup.lastElementChild.remove();
    }

    const cols = Array.from(colgroup.children);

    // Measure only the columns that don't have an explicit width yet.
    const needsMeasure = cols.some((col) => !col.style.width);
    if (needsMeasure) {
      const measured = new Array(colCount).fill(null);
      Array.from(table.rows).forEach((row) => {
        let col = 0;
        Array.from(row.cells).forEach((cell) => {
          const span = cell.colSpan || 1;
          const width = cell.getBoundingClientRect().width / span;
          for (let i = 0; i < span; i += 1) {
            if (measured[col + i] === null) measured[col + i] = width;
          }
          col += span;
        });
      });
      cols.forEach((col, i) => {
        if (!col.style.width) {
          col.style.width = `${Math.round(measured[i] || 120)}px`;
        }
      });
    }

    table.style.tableLayout = 'fixed';
    const total = cols.reduce((sum, col) => sum + (parseFloat(col.style.width) || 0), 0);
    table.style.width = `${total}px`;

    return { colgroup, cols };
  }

  destroy() {
    const wrap = this.editor.contentWrap;
    wrap.removeEventListener('mousemove', this._onMove);
    wrap.removeEventListener('mouseleave', this._onLeave);
    wrap.removeEventListener('mousedown', this._onDown);
    this._clearHandles();
  }
}