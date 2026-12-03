// build-css.mjs — cross-platform CSS concatenation
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const files = [
  'styles/editor.css',
  'styles/toolbar.css',
  'styles/table.css',
  'styles/themes.css',
];

let output = '/* My Rich Text Editor — bundled CSS */\n';

for (const file of files) {
  if (!existsSync(file)) {
    console.error(`❌ Missing file: ${file}`);
    process.exit(1);
  }
  const content = await readFile(file, 'utf8');
  output += `\n/* ==== ${file} ==== */\n${content}\n`;
}

if (!existsSync('dist')) await mkdir('dist', { recursive: true });
await writeFile('dist/rich-editor.min.css', output, 'utf8');

console.log('✅ dist/rich-editor.min.css created');