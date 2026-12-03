import { createEl, closest } from '../utils/DOMUtils.js';
import { getSelectedCells, setRange } from '../utils/SelectionUtils.js';

/* ------------------------------------------------------------- helpers */

/** Map every cell to its grid position, resolving rowspan/colspan. */
export function buildGrid(table) {
  const grid = [];
  const cellPos = new Map();

  Array.from(table.rows).forEach((row, r) => {
    grid[r] = grid[r] || [];
    let col = 0;
    Array.from(row.cells).forEach((cell) => {
      while (grid[r][col]) col += 1;
      const rowspan = cell.rowSpan || 1;
      const colspan = cell.colSpan || 1;
      for (let i = 0; i < rowspan; i += 1) {
        grid[r + i] = grid[r + i] || [];
        for (let j = 0; j < colspan; j += 1) grid[r + i][col + j] = cell;
      }
      cellPos.set(cell, { row: r, col, rowspan, colspan });
      col += colspan;
    });
  });

  return { grid, cellPos };
}

export function getCellFromSelection(editor) {
  const range = editor.selection.getRange();
  if (!range) return null;
  const node = range.startContainer;
  return closest(node, 'td,th', editor.editable);
}

function getTable(editor) {
  const cell = getCellFromSelection(editor);
  return cell ? cell.closest('table') : null;
}

/** Insert `newCell` into `row` so it occupies column `colIndex`. */
function insertCellAtColumn(row, colIndex, newCell) {
  let col = 0;
  for (const cell of Array.from(row.cells)) {
    const span = cell.colSpan || 1;
    if (col >= colIndex || col + span > colIndex) {
      row.insertBefore(newCell, cell);
      return;
    }
    col += span;
  }
  row.appendChild(newCell);
}

function focusCell(cell) {
  const range = document.createRange();
  range.selectNodeContents(cell);
  range.collapse(true);
  setRange(range);
}

/* --------------------------------------------------------- registration */

export function registerTables(editor) {
  const c = editor.commands;

  c.register('insertTable', {
    exec: (ed, { rows = 3, cols = 3 } = {}) => {
      const table = createEl('table');
      const tbody = createEl('tbody');
      for (let r = 0; r < rows; r += 1) {
        const tr = createEl('tr');
        for (let col = 0; col < cols; col += 1) {
          tr.appendChild(createEl('td', { html: '<br>' }));
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);

      editor.focus();
      const range = editor.selection.getRange();
      if (range) {
        range.deleteContents();
        range.insertNode(table);
        // Place the caret in the first cell.
        const firstCell = table.querySelector('td');
        if (firstCell) focusCell(firstCell);
      } else {
        editor.editable.appendChild(table);
      }
      return true;
    },
  });

  c.register('addRowAbove', { exec: (ed) => addRow(ed, true) });
  c.register('addRowBelow', { exec: (ed) => addRow(ed, false) });
  c.register('deleteRow', { exec: (ed) => deleteRow(ed) });

  c.register('addColumnLeft', { exec: (ed) => addColumn(ed, true) });
  c.register('addColumnRight', { exec: (ed) => addColumn(ed, false) });
  c.register('deleteColumn', { exec: (ed) => deleteColumn(ed) });

  c.register('deleteTable', {
    exec: (ed) => { const t = getTable(ed); if (t) t.remove(); },
  });

  c.register('mergeCells', { exec: (ed) => mergeCells(ed) });
  c.register('splitCell', { exec: (ed) => splitCell(ed) });

  c.register('cellBackground', {
    exec: (ed, color) => forEachSelectedCell(ed, (cell) => {
      cell.style.backgroundColor = color;
    }),
  });

  c.register('cellBorder', {
    exec: (ed, { color = '#cccccc', width = 1, style = 'solid' } = {}) => {
      forEachSelectedCell(ed, (cell) => {
        cell.style.border = `${width}px ${style} ${color}`;
      });
    },
  });

  c.register('cellPadding', {
    exec: (ed, padding) => forEachSelectedCell(ed, (cell) => {
      cell.style.padding = `${padding}px`;
    }),
  });

  c.register('cellAlign', {
    exec: (ed, { horizontal, vertical } = {}) => forEachSelectedCell(ed, (cell) => {
      if (horizontal) cell.style.textAlign = horizontal;
      if (vertical) cell.style.verticalAlign = vertical;
    }),
  });
}

/* ------------------------------------------------------------- actions */

function forEachSelectedCell(editor, fn) {
  const cells = getSelectedCells(editor.editable);
  if (!cells.length) {
    const cell = getCellFromSelection(editor);
    if (cell) fn(cell);
    return;
  }
  cells.forEach(fn);
}

function addRow(editor, above) {
  const table = getTable(editor);
  const cell = getCellFromSelection(editor);
  if (!table || !cell) return;

  const rowIndex = cell.parentElement.rowIndex;
  const { grid } = buildGrid(table);
  const colCount = grid[0]?.length || 1;

  const newRow = table.insertRow(above ? rowIndex : rowIndex + 1);
  for (let i = 0; i < colCount; i += 1) {
    newRow.appendChild(createEl('td', { html: '<br>' }));
  }
  focusCell(newRow.cells[0]);
}

function deleteRow(editor) {
  const table = getTable(editor);
  const cell = getCellFromSelection(editor);
  if (!table || !cell) return;
  if (table.rows.length <= 1) { table.remove(); return; }
  table.deleteRow(cell.parentElement.rowIndex);
}

function addColumn(editor, left) {
  const table = getTable(editor);
  const cell = getCellFromSelection(editor);
  if (!table || !cell) return;

  const { cellPos } = buildGrid(table);
  const pos = cellPos.get(cell);
  if (!pos) return;

  const targetCol = left ? pos.col : pos.col + pos.colspan;

  Array.from(table.rows).forEach((row) => {
    insertCellAtColumn(row, targetCol, createEl('td', { html: '<br>' }));
  });
}

function deleteColumn(editor) {
  const table = getTable(editor);
  const cell = getCellFromSelection(editor);
  if (!table || !cell) return;

  const { cellPos } = buildGrid(table);
  const pos = cellPos.get(cell);
  if (!pos) return;
  const targetCol = pos.col;

  const { grid } = buildGrid(table);
  const colCount = grid[0]?.length || 1;
  if (colCount <= 1) { table.remove(); return; }

  Array.from(table.rows).forEach((row) => {
    let col = 0;
    for (const rowCell of Array.from(row.cells)) {
      const span = rowCell.colSpan || 1;
      if (col <= targetCol && targetCol < col + span) {
        if (span > 1) rowCell.colSpan = span - 1;
        else rowCell.remove();
        break;
      }
      col += span;
    }
  });

  // Keep the colgroup in sync so resizing stays accurate.
  const colgroup = table.querySelector('colgroup');
  if (colgroup && colgroup.children.length > targetCol) {
    colgroup.children[targetCol].remove();
  }
}

function mergeCells(editor) {
  const table = getTable(editor);
  if (!table) return;

  const cells = getSelectedCells(editor.editable);
  if (cells.length < 2) return;

  const { grid, cellPos } = buildGrid(table);
  let minRow = Infinity; let minCol = Infinity; let maxRow = -1; let maxCol = -1;

  cells.forEach((cell) => {
    const pos = cellPos.get(cell);
    if (!pos) return;
    minRow = Math.min(minRow, pos.row);
    minCol = Math.min(minCol, pos.col);
    maxRow = Math.max(maxRow, pos.row + pos.rowspan - 1);
    maxCol = Math.max(maxCol, pos.col + pos.colspan - 1);
  });

  const anchor = grid[minRow]?.[minCol];
  if (!anchor) return;

  // Collect content from the other cells being merged.
  const extra = cells
    .filter((cell) => cell !== anchor && cell.innerHTML.trim() && cell.innerHTML.trim() !== '<br>')
    .map((cell) => cell.innerHTML);

  anchor.colSpan = maxCol - minCol + 1;
  anchor.rowSpan = maxRow - minRow + 1;
  if (extra.length) anchor.innerHTML += `<br>${extra.join('<br>')}`;

  for (let r = minRow; r <= maxRow; r += 1) {
    for (let col = minCol; col <= maxCol; col += 1) {
      const cell = grid[r]?.[col];
      if (cell && cell !== anchor && cell.isConnected) cell.remove();
    }
  }

  focusCell(anchor);
}

function splitCell(editor) {
  const cell = getCellFromSelection(editor);
  if (!cell) return;

  const rowspan = cell.rowSpan || 1;
  const colspan = cell.colSpan || 1;
  if (rowspan === 1 && colspan === 1) return;

  const table = cell.closest('table');
  const { cellPos } = buildGrid(table);
  const pos = cellPos.get(cell);
  if (!pos) return;

  const html = cell.innerHTML;
  const rowIndex = cell.parentElement.rowIndex;

  cell.remove();

  for (let r = 0; r < rowspan; r += 1) {
    const row = table.rows[rowIndex + r];
    if (!row) continue;
    for (let col = 0; col < colspan; col += 1) {
      const newCell = createEl('td', { html: r === 0 && col === 0 ? html : '<br>' });
      insertCellAtColumn(row, pos.col + col, newCell);
    }
  }
}